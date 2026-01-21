import { withAuth } from "next-auth/middleware";

export default withAuth({
  callbacks: {
    authorized({ token }) {
      return !!token?.user;
    },
  },
});

export const config = {
  matcher: ["/dashboard/:path*", "/api/:path*"],
};
