import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
// Change `my-repo-name` to your GitHub repository name.
// Example: https://github.com/yourname/my-repo-name
export default defineConfig({
    plugins: [react()],
    resolve: {
        alias: {
            "@": new URL("./src", import.meta.url).pathname
        }
    },
    base: "/RSVPReaderApp/"
});
