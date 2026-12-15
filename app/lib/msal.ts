import { PublicClientApplication } from "@azure/msal-browser";

export const msalInstance = new PublicClientApplication({
  auth: {
    clientId: process.env.NEXT_PUBLIC_AZURE_AD_CLIENT_ID || "ce47f263-ad32-4221-b189-9e671b8b764d",
    authority: `https://login.microsoftonline.com/${process.env.NEXT_PUBLIC_AZURE_AD_TENANT_ID || "addbeaa3-07ae-4c99-81a9-185f9387073a"}`,
    redirectUri: process.env.NEXT_PUBLIC_AZURE_REDIRECT_URI || "http://127.0.0.1:3001",
  },
  cache: {
    cacheLocation: "localStorage",
  },
});

export const loginRequest = {
  scopes: ["openid", "profile", "email", "User.Read"],
};
