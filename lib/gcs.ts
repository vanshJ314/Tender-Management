import { Storage } from "@google-cloud/storage";

/**
 * Validate environment variables at startup.
 * Fail fast if misconfigured.
 */
function validateGCSConfig() {
  const required = [
    "GCP_PROJECT_ID",
    "GCS_BUCKET_NAME",
    "GOOGLE_APPLICATION_CREDENTIALS",
  ];

  const missing = required.filter((key) => !process.env[key]);

  if (missing.length > 0) {
    throw new Error(
      `❌ GCS configuration error. Missing env vars: ${missing.join(", ")}`
    );
  }
}

validateGCSConfig();

export const storage = new Storage({
  projectId: process.env.GCP_PROJECT_ID,
  keyFilename: process.env.GOOGLE_APPLICATION_CREDENTIALS,
});

export const bucket = storage.bucket(process.env.GCS_BUCKET_NAME!);
