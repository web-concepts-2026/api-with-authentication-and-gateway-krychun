import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildApp } from '../src/build-app.js';
import { signToken, createPayload } from '../src/jwt.js';

const config = {
    userLogin: 'maria',
    userPassword: 'password123',
    jwtSecret: 'secret-test',
    apiBaseUrl: 'https://api.test'
};

const fakeData = {
    data: [{id: 1, name: 'Test product'}],
    pagination: {page: 2, limit: 5, totalPages: 3, hasPrev: true, hasNext: true}
};

function nowInSeconds(){
    return Math.floor(Date.now() / 1000);
}

function makeValidToken(){
    return signToken(createPayload('maria', nowInSeconds(), 1000), config.jwtSecret);
}

function makeJsonResponse(body, status){
    return new Response(JSON.stringify(body), {
        status: status,
        headers: {'Content-Type': 'application/json'}
    });
}

async function fetchReturnsFakeData(){
    return makeJsonResponse(fakeData, 200);
}

async function fetchReturnsServerError(){
    return makeJsonResponse({error: 'boom'}, 500);
}

async function fetchThrowsNetworkError(){
    throw new TypeError('fetch failed');
}

test('GET /api/products with valid token returns data from external API', async function(t){
  const fetchMock = t.mock.method(globalThis, 'fetch', fetchReturnsFakeData);
  const app = buildApp(config);

  const response = await app.inject({
    method: 'GET',
    url: '/api/products?page=2&limit=5',
    headers: {authorization: 'Bearer ' + makeValidToken()}
  });

  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.json(), fakeData);

  assert.equal(fetchMock.mock.callCount(), 1);
  const calledUrl = fetchMock.mock.calls[0].arguments[0];
  assert.equal(calledUrl, 'https://api.test/products?page=2&limit=5');

  await app.close();
});

test('GET /api/products without token returns 401 and does not call fetch', async function(t){
  const fetchMock = t.mock.method(globalThis, 'fetch', fetchReturnsFakeData);
  const app = buildApp(config);

  const response = await app.inject({method: 'GET', url: '/api/products'});

  assert.equal(response.statusCode, 401);
  assert.equal(typeof response.json().error, 'string');
  assert.equal(fetchMock.mock.callCount(), 0);

  await app.close();
});

test('GET /api/products with wrong scheme returns 401', async function(t){
  const fetchMock = t.mock.method(globalThis, 'fetch', fetchReturnsFakeData);
  const app = buildApp(config);

  const response = await app.inject({
    method: 'GET',
    url: '/api/products',
    headers: {authorization: 'Basic ' + makeValidToken()}
  });

  assert.equal(response.statusCode, 401);
  assert.equal(fetchMock.mock.callCount(), 0);

  await app.close();
});

test('GET /api/products with malformed token returns 401', async function(t){
  const fetchMock = t.mock.method(globalThis, 'fetch', fetchReturnsFakeData);
  const app = buildApp(config);

  const response = await app.inject({
    method: 'GET',
    url: '/api/products',
    headers: {authorization: 'Bearer abc.def.ghi'}
  });

  assert.equal(response.statusCode, 401);
  assert.equal(fetchMock.mock.callCount(), 0);

  await app.close();
});

test('GET /api/products with expired token returns 401', async function(t){
  const fetchMock = t.mock.method(globalThis, 'fetch', fetchReturnsFakeData);
  const app = buildApp(config);

  const longAgo = nowInSeconds() - 2000;
  const expiredToken = signToken(createPayload('anna', longAgo, 900), config.jwtSecret);

  const response = await app.inject({
    method: 'GET',
    url: '/api/products',
    headers: {authorization: 'Bearer ' + expiredToken}
  });

  assert.equal(response.statusCode, 401);
  assert.equal(fetchMock.mock.callCount(), 0);

  await app.close();
});

test('GET /api/products returns 502 when external API returns an error', async function(t){
  t.mock.method(globalThis, 'fetch', fetchReturnsServerError);
  const app = buildApp(config);

  const response = await app.inject({
    method: 'GET',
    url: '/api/products',
    headers: {authorization: 'Bearer ' + makeValidToken()}
  });

  assert.equal(response.statusCode, 502);
  assert.equal(typeof response.json().error, 'string');

  await app.close();
});

test('GET /api/products returns 502 when external API is unavailable', async function(t){
  t.mock.method(globalThis, 'fetch', fetchThrowsNetworkError);
  const app = buildApp(config);

  const response = await app.inject({
    method: 'GET',
    url: '/api/products',
    headers: {authorization: 'Bearer ' + makeValidToken()}
  });

  assert.equal(response.statusCode, 502);
  assert.equal(typeof response.json().error, 'string');

  await app.close();
});

test('POST /auth with correct credentials returns a token', async function(){
  const app = buildApp(config);

  const response = await app.inject({
    method: 'POST',
    url: '/auth',
    payload: {login: 'maria', password: 'password123'}
  });

  assert.equal(response.statusCode, 200);
  assert.equal(response.json().token.split('.').length, 3);

  await app.close();
});

test('POST /auth with wrong password returns 401', async function(){
  const app = buildApp(config);

  const response = await app.inject({
    method: 'POST',
    url: '/auth',
    payload: {login: 'maria', password: 'wrong'}
  });

  assert.equal(response.statusCode, 401);

  await app.close();
});
