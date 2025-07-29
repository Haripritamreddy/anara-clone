from fastapi import FastAPI, UploadFile, File, Form, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from markitdown import MarkItDown
from google import genai
from google.genai import types
from pinecone import Pinecone, ServerlessSpec
import os
from dotenv import load_dotenv
from auth import get_current_user, User
from typing import List

load_dotenv()

app = FastAPI()

# Configure CORS
origins = [
    "http://localhost:3000",  # Your frontend dev server
    "http://127.0.0.1:3000",  # Alternative localhost
    # Add your production frontend URL here later
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)

# Assume these are configured via environment variables
# The client will automatically pick up the GEMINI_API_KEY
client = genai.Client()
pc = Pinecone(api_key=os.getenv("PINECONE_API_KEY"))
md = MarkItDown()

INDEX_NAME = "anara-clone-index" # Replace with your desired index name
EMBEDDING_DIMENSION = 3072

# Create the Pinecone index if it doesn't exist
if INDEX_NAME not in pc.list_indexes().names():
    pc.create_index(
        name=INDEX_NAME,
        dimension=EMBEDDING_DIMENSION,
        metric="cosine",
        spec=ServerlessSpec(
            cloud="aws",
            region="us-east-1"
        )
    )

pinecone_index = pc.Index(INDEX_NAME)

def create_smart_chunks(text: str, max_chunk_size: int = 800, overlap: int = 100) -> List[str]:
    """
    Create intelligent chunks that are larger and more meaningful than simple paragraph splits.
    
    Args:
        text: The text to chunk
        max_chunk_size: Maximum characters per chunk
        overlap: Character overlap between chunks
    
    Returns:
        List of text chunks
    """
    if len(text) <= max_chunk_size:
        return [text]
    
    chunks = []
    start = 0
    
    while start < len(text):
        # Calculate end position
        end = start + max_chunk_size
        
        # If we're at the end of the text, take the rest
        if end >= len(text):
            chunks.append(text[start:].strip())
            break
        
        # Try to find a good breaking point (sentence end, paragraph, etc.)
        # Look for sentence endings within the last 200 characters
        search_start = max(end - 200, start)
        
        # Look for sentence endings (., !, ?) followed by space or newline
        for i in range(end, search_start, -1):
            if i < len(text) and text[i] in '.!?' and (i + 1 >= len(text) or text[i + 1] in ' \n\t'):
                end = i + 1
                break
        else:
            # If no sentence ending found, look for paragraph breaks
            for i in range(end, search_start, -1):
                if i < len(text) and text[i:i+2] == '\n\n':
                    end = i
                    break
            else:
                # If no paragraph break, look for any whitespace
                for i in range(end, search_start, -1):
                    if i < len(text) and text[i] in ' \n\t':
                        end = i
                        break
        
        # Extract chunk and clean it
        chunk = text[start:end].strip()
        if chunk:  # Only add non-empty chunks
            chunks.append(chunk)
        
        # Move start position with overlap
        start = max(end - overlap, start + 1)  # Ensure we always move forward
    
    print(f"📊 Smart chunking: {len(text)} chars → {len(chunks)} chunks (avg {len(text)//len(chunks) if chunks else 0} chars/chunk)")
    return chunks

class UrlIngestRequest(BaseModel):
    urls: List[str]
    folder_id: str

@app.post("/ingest/url")
async def ingest_urls(
    request: UrlIngestRequest,
    current_user: User = Depends(get_current_user)
):
    print(f"🚀 URL ingest request: {request}")
    print(f"👤 Current user: {current_user}")
    
    user_id = current_user.id
    try:
        for url in request.urls:
            print(f"🌐 Processing URL: {url}")
            # 2. Convert to Markdown
            result = md.convert(url)
            markdown_content = result.text_content
            print(f"📄 Markdown content length: {len(markdown_content)}")

            # 3. Chunk the content with better strategy
            chunks = create_smart_chunks(markdown_content)
            print(f"📦 Created {len(chunks)} chunks")

            # 4. Embed chunks in batches (max 100 per batch)
            all_embeddings = []
            batch_size = 100
            
            for i in range(0, len(chunks), batch_size):
                batch_chunks = chunks[i:i + batch_size]
                print(f"🔢 Processing batch {i//batch_size + 1}/{(len(chunks) + batch_size - 1)//batch_size} ({len(batch_chunks)} chunks)")
                
                result = client.models.embed_content(
                    model="models/gemini-embedding-001",
                    contents=batch_chunks,
                    config=types.EmbedContentConfig(task_type="RETRIEVAL_DOCUMENT")
                )
                all_embeddings.extend(result.embeddings)
            
            print(f"🔢 Generated {len(all_embeddings)} total embeddings")

            vectors_to_upsert = []
            for i, (chunk, embedding) in enumerate(zip(chunks, all_embeddings)):
                vectors_to_upsert.append({
                    "id": f"{url}#chunk{i}",
                    "values": embedding.values,
                    "metadata": {
                        "user_id": user_id,
                        "folder_id": request.folder_id,
                        "document_title": url,
                        "chunk_text": chunk
                    }
                })

            # 5. Upsert to Pinecone in user's namespace
            print(f"📌 Upserting {len(vectors_to_upsert)} vectors to Pinecone")
            pinecone_index.upsert(vectors=vectors_to_upsert, namespace=user_id)
            print(f"✅ Successfully processed {url}")

        return {"status": "success", "urls": request.urls}
    except Exception as e:
        print(f"❌ Error processing URLs: {str(e)}")
        import traceback
        traceback.print_exc()
        return {"status": "error", "message": str(e)}


@app.post("/ingest/file")
async def ingest_files(
    files: List[UploadFile] = File(...),
    folder_id: str = Form(...),
    current_user: User = Depends(get_current_user)
):
    print(f"🚀 File ingest request - files: {len(files)}, folder_id: {folder_id}")
    print(f"👤 Current user: {current_user}")
    
    user_id = current_user.id
    
    try:
        for file in files:
            print(f"📁 Processing file: {file.filename}")
            # 1. Save file temporarily
            file_path = f"/tmp/{file.filename}"
            
            # Create directory structure if needed
            directory = os.path.dirname(file_path)
            if directory and not os.path.exists(directory):
                os.makedirs(directory, exist_ok=True)
                print(f"📂 Created directory: {directory}")
            
            with open(file_path, "wb") as buffer:
                buffer.write(await file.read())
            print(f"💾 File saved to: {file_path}")

            # 2. Convert to Markdown
            result = md.convert(file_path)
            markdown_content = result.text_content
            print(f"📄 Markdown content length: {len(markdown_content)}")

            # 3. Chunk the content with better strategy
            chunks = create_smart_chunks(markdown_content)
            print(f"📦 Created {len(chunks)} chunks")

            # 4. Embed chunks in batches (max 100 per batch)
            all_embeddings = []
            batch_size = 100
            
            for i in range(0, len(chunks), batch_size):
                batch_chunks = chunks[i:i + batch_size]
                print(f"🔢 Processing batch {i//batch_size + 1}/{(len(chunks) + batch_size - 1)//batch_size} ({len(batch_chunks)} chunks)")
                
                result = client.models.embed_content(
                    model="models/gemini-embedding-001",
                    contents=batch_chunks,
                    config=types.EmbedContentConfig(task_type="RETRIEVAL_DOCUMENT")
                )
                all_embeddings.extend(result.embeddings)
            
            print(f"🔢 Generated {len(all_embeddings)} total embeddings")

            vectors_to_upsert = []
            for i, (chunk, embedding) in enumerate(zip(chunks, all_embeddings)):
                vectors_to_upsert.append({
                    "id": f"{file.filename}#chunk{i}",
                    "values": embedding.values,
                    "metadata": {
                        "user_id": user_id,
                        "folder_id": folder_id,
                        "document_title": file.filename,
                        "chunk_text": chunk
                    }
                })

            # 5. Upsert to Pinecone in user's namespace
            print(f"📌 Upserting {len(vectors_to_upsert)} vectors to Pinecone")
            pinecone_index.upsert(vectors=vectors_to_upsert, namespace=user_id)
            print(f"✅ Successfully processed {file.filename}")
            
            # 6. Clean up temporary file
            try:
                os.remove(file_path)
                print(f"🗑️ Cleaned up temporary file: {file_path}")
            except OSError:
                print(f"⚠️ Could not remove temporary file: {file_path}")

        return {"status": "success", "filenames": [file.filename for file in files]}
    except Exception as e:
        print(f"❌ Error processing files: {str(e)}")
        import traceback
        traceback.print_exc()
        return {"status": "error", "message": str(e)}

@app.delete("/folders/{folder_id}")
async def delete_folder(
    folder_id: str,
    current_user: User = Depends(get_current_user)
):
    user_id = current_user.id
    
    try:
        # Delete all vectors for this folder from Pinecone
        # First, get all vector IDs for this folder
        query_response = pinecone_index.query(
            namespace=user_id,
            vector=[0.0] * EMBEDDING_DIMENSION,  # Dummy vector
            filter={"folder_id": folder_id},
            top_k=10000,  # Large number to get all
            include_metadata=False
        )
        
        # Extract vector IDs
        vector_ids = [match.id for match in query_response.matches]
        
        # Delete vectors in batches (Pinecone has limits)
        batch_size = 1000
        for i in range(0, len(vector_ids), batch_size):
            batch = vector_ids[i:i + batch_size]
            pinecone_index.delete(ids=batch, namespace=user_id)
        
        return {"status": "success", "deleted_vectors": len(vector_ids)}
    except Exception as e:
        return {"status": "error", "message": str(e)}

@app.get("/")
def read_root():
    return {"Hello": "World"}
