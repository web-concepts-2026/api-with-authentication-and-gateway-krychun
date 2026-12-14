import path from 'node:path';
import {fileURLToPath} from 'node:url';
import Fastify from 'fastify';
import fastifyStatic from '@fastify/static';
import {signToken, verifyToken, createPayload} from './jwt.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const TOKEN_TTL = 15 * 60;

function nowInSeconds(){
    return Math.floor(Date.now() / 1000);
}

function isValidLogin(body, config) {
  if (body === null || body === undefined) {
    return false;
  }
  if (typeof body.login !== 'string') {
    return false;
  }
  if (typeof body.password !== 'string') {
    return false;
  }
  if (body.login !== config.userLogin) {
    return false;
  }
  if (body.password !== config.userPassword) {
    return false;
  }
  return true;
}

export function buildApp(config){
    const app = Fastify();
    const publicDir = path.join(currentDir, '..', 'public');
    app.register(fastifyStatic, {root: publicDir});

    app.post('/auth', async function(request, reply){
        if (isValidLogin(request.body, config) === false){
            reply.code(401);
            return {error: 'Invalid login or password'};
        }

        const payload = createPayload(request.body.login, nowInSeconds(), TOKEN_TTL);
        const token = signToken(payload, config.jwtSecret);
        return {token: token};
    });

    app.register(async function apiRoutes(api){
        api.addHook('onRequest', async function checkToken(request, reply) {
            const header = request.headers.authorization;
            if (typeof header !== 'string'){
                return reply.code(401).send({error: 'Missing authorization header'});
            }

            if (header.startsWith('Bearer ') === false){
                return reply.code(401).send({error: 'Authorization scheme must be bearer'});
            }

            const token = header.slice(7);
            const payload = verifyToken(token, config.jwtSecret, nowInSeconds());

            if (payload === null){
                return reply.code(401).send({error: 'Invalid token'});
            }

            request.user = payload;
        });

        api.get('/products', async function (request, reply){
            const params = new URLSearchParams();

            if (request.query.page !== undefined){
                params.set('page', request.query.page);
            }
            if (request.query.limit !== undefined){
                params.set('limit', request.query.limit);
            }
            if (request.query.search !== undefined){
                params.set('search', request.query.search);
            }

            const url = config.apiBaseUrl + '/products?' + params.toString();

            let response;
            try{
                response = await fetch(url, {signal: AbortSignal.timeout(5000)});
            } catch(err){
                reply.code(502);
                return {error: 'External API is unavailable'};
            }

            if (response.ok === false){
                reply.code(502);
                return {error: 'External API returned status ' + response.status};
            }

            let data;
            try{
                data = await response.json();
            } catch(err){
                reply.code(502);
                return {error: 'Invalid response from external APL'};
            }
            return data;
        });
    }, {prefix: '/api'});
    return app;
}
