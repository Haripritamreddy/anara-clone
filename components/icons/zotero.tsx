import { SVGProps } from "react";

export const Zotero = (props: SVGProps<SVGSVGElement>) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="1em"
    height="1em"
    viewBox="0 0 256 256"
    {...props}
  >
    <path
      fill="currentColor"
      d="M208 28H48a20 20 0 0 0-20 20v160a20 20 0 0 0 20 20h160a20 20 0 0 0 20-20V48a20 20 0 0 0-20-20M92 204V100h28v104Zm80-136v44h-44v28h44v44h28v-44h20v-28h-20V68Z"
    />
  </svg>
);

