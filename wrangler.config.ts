import { defineWranglerConfig } from "wrangler/experimental-config";

// HonoX は cf がまだ自動セットアップできない。アセットの出力先だけここに残す。
export default defineWranglerConfig({
  assetsDirectory: "./dist"
});
