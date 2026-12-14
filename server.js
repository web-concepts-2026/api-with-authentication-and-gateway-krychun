import { buildApp } from './src/build-app.js';

const config = {
  userLogin: process.env.USER_LOGIN,
  userPassword: process.env.USER_PASSWORD,
  jwtSecret: process.env.JWT_SECRET,
  apiBaseUrl: process.env.API_BASE_URL
};

for (const key of Object.keys(config)) {
  if (!config[key]) {
    throw new Error('Missing env variable for ' + key);
  }
}

const app = buildApp(config);
const port = Number(process.env.PORT) || 3000;
await app.listen({ port: port });
console.log('Server running at http://localhost:' + port);
