import { server } from './index.js';
import dotenv from 'dotenv';
dotenv.config();

// Back4app provides PORT environment variable, fallback to 5000 for local development
const PORT = process.env.PORT || process.env.APPLICATION_PORT || 8080;

server.listen(PORT, '0.0.0.0', () => {
    console.log(` Server is running on port ${PORT}`);
});

