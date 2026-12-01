declare namespace Cloudflare {
  interface Env {
    DB?: D1Database;
    BUCKET?: R2Bucket;
    SOULLY_ADMIN_EMAIL?: string;
  }
}
