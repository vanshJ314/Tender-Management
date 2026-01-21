// import { NextAuthOptions } from "next-auth";
// import CredentialsProvider from "next-auth/providers/credentials";
// import bcrypt from "bcryptjs";
// import { prisma } from "./prisma";

// export const authOptions: NextAuthOptions = {
//   providers: [
//     CredentialsProvider({
//       name: "Credentials",
//       credentials: {
//         email: {},
//         password: {},
//       },
//       async authorize(credentials) {
//         if (!credentials?.email || !credentials.password) return null;

//         const user = await prisma.user.findUnique({
//           where: { email: credentials.email },
//         });

//         if (!user) return null;

//         const valid = await bcrypt.compare(credentials.password, user.password);
//         if (!valid) return null;

//         return {
//           id: user.id,
//           name: user.name,
//           email: user.email,
//           role: user.role,
//           director_code: user.director_code,
//         };
//       },
//     }),
//   ],
//   session: { strategy: "jwt" },
//   callbacks: {
//     async jwt({ token, user }) {
//       if (user) token.user = user;
//       return token;
//     },
//     async session({ session, token }) {
//       session.user = token.user as any;
//       return session;
//     },
//   },
//   pages: {
//     signIn: "/auth/login",
//   },
// };


//og gpt
// src/lib/auth.ts
// NextAuth options wired to Prisma + Credentials provider.
// - Returns user object with id, name, email, role, directorCode
// - JWT session strategy so session contains role & directorCode
// - NEXTAUTH_SECRET should be set in env


//phase 2 correct code
// import { NextAuthOptions } from "next-auth";
// import CredentialsProvider from "next-auth/providers/credentials";
// import bcrypt from "bcryptjs";
// import { prisma } from "./prisma";

// export const authOptions: NextAuthOptions = {
//   providers: [
//     CredentialsProvider({
//       id: "credentials",
//       name: "Credentials",
//       credentials: {
//         email: { label: "Email", type: "text", placeholder: "you@company.com" },
//         password: { label: "Password", type: "password" },
//       },
//       async authorize(credentials) {
//         if (!credentials?.email || !credentials.password) return null;

//         const user = await prisma.user.findUnique({
//           where: { email: credentials.email.toLowerCase() },
//         });

//         if (!user) return null;

//         const isValid = await bcrypt.compare(credentials.password, user.password);
//         if (!isValid) return null;

//         // Return the public subset of the user for NextAuth
//         return {
//           id: user.id,
//           name: user.name,
//           email: user.email,
//           role: user.role,
//           directorCode: user.directorCode ?? null,
//         } as any;
//       },
//     }),
//   ],

//   // Use JWT sessions so we can carry role info to client securely
//   session: {
//     strategy: "jwt",
//   },

//   callbacks: {
//     // Persist user details in the token on sign-in
//     async jwt({ token, user }) {
//       if (user) {
//         token.user = user;
//       }
//       return token;
//     },

//     // Expose user details (role, directorCode) in the session on the client
//     async session({ session, token }) {
//       if ((token as any).user) {
//         session.user = (token as any).user;
//       }
//       return session;
//     },
//   },

//   pages: {
//     signIn: "/auth/login",
//   },

//   // Ensure this is set in your .env
//   secret: process.env.NEXTAUTH_SECRET,
// };
// // token.user shape:
// // { id, name, email, role, directorCode }


//phase 3 code

import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials.password) return null;

        const user = await prisma.user.findUnique({
          where: { email: credentials.email },
        });

        if (!user || !user.isActive) return null;

        const isValid = await bcrypt.compare(credentials.password, user.password);
        if (!isValid) return null;

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          director_code: user.directorCode,
        };
      },
    }),
  ],

  session: { strategy: "jwt" },

  callbacks: {
    async jwt({ token, user }) {
      if (user) token.user = user;
      return token;
    },

    async session({ session, token }) {
      session.user = token.user as any;
      return session;
    },
  },

  pages: {
    signIn: "/auth/login",
  },

  secret: process.env.NEXTAUTH_SECRET,
};
