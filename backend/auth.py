from fastapi import Depends, HTTPException
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError, jwt
from pydantic import BaseModel
import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

SECRET_KEY = os.getenv("NEXTAUTH_SECRET")
ALGORITHM = "HS512"

# Debug: Print secret key status on module load
print(f"🔧 Auth module loaded - SECRET_KEY available: {SECRET_KEY is not None}")
if SECRET_KEY:
    print(f"🔐 SECRET_KEY length: {len(SECRET_KEY)}")
else:
    print("❌ NEXTAUTH_SECRET not found in environment variables!")

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="token")

class User(BaseModel):
    id: str
    name: str | None = None
    email: str | None = None

async def get_current_user(token: str = Depends(oauth2_scheme)):
    print(f"🔑 Received token: {token[:50]}...")
    print(f"🔐 SECRET_KEY type: {type(SECRET_KEY)}, length: {len(SECRET_KEY) if SECRET_KEY else 'None'}")
    print(f"🔧 Algorithm: {ALGORITHM}")
    
    credentials_exception = HTTPException(
        status_code=401,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        print(f"✅ JWT decoded successfully: {payload}")
        email: str = payload.get("email")
        if email is None:
            raise credentials_exception
        # In a real app, you might fetch the user from a database here
        # For now, we'll just use the email from the token
        return User(id=email, email=email)
    except JWTError as e:
        print(f"❌ JWT Error: {str(e)}")
        print(f"❌ JWT Error type: {type(e)}")
        raise credentials_exception
