import { existsSync } from "fs";
import path from "path";

export function publicImage(src: string): string | null {
  return existsSync(path.join(process.cwd(), "public", src)) ? src : null;
}
