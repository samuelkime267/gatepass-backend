import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import { env } from "@/config/env";

passport.use(
  new GoogleStrategy(
    {
      clientID: env.GOOGLE_CLIENT_LOGIN,
      clientSecret: env.GOOGLE_CLIENT_SECRET,
      callbackURL: "/auth/google/callback",
    },
    async (_accessToken, _refreshToken, profile, done) => {
      try {
        const email = profile.emails?.[0]?.value;
        if (!email) return done(new Error("No email from Google"));
        return done(null, {
          googleId: profile.id,
          email,
          name: profile.displayName,
        });
      } catch (err) {
        return done(err as Error);
      }
    },
  ),
);

export { passport };
