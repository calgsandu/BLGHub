This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Discord OAuth (legare cont)

Butonul «Conectează Discord» din /cont (tab Conturi) folosește `linkSocial` din Neon Auth. Setup necesar (o singură dată):

1. https://discord.com/developers/applications → New Application → OAuth2.
2. Redirect URI: adaugă callback-ul Neon Auth al proiectului (Neon Console → Auth → provider Discord îl afișează exact).
3. Copiază Client ID + Client Secret în Neon Console → Auth → Providers → Discord → Enable.
4. Fără env local suplimentar — providerul e configurat în Neon, aplicația doar apelează `authClient.linkSocial({ provider: "discord" })`.

Fără acest setup, butonul redirecționează spre o eroare Neon Auth (provider disabled).
