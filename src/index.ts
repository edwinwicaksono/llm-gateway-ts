import "dotenv/config";
import { createApp } from "./app";

createApp().listen(8080, () => console.log("gateway jalan di port 8080"));