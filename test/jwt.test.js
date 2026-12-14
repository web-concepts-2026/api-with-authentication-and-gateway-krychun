import {test} from 'node:test';
import assert from 'node:assert/strict';
import {signToken, verifyToken, createPayload} from '../src/jwt.js';

const SECRET = 'test-secret';
const NOW = 1000000;
const TTL = 1000;

test('createPayload sets login, iat and exp after 15 minutes', function(){
    const payload = createPayload('maria', NOW, TTL);
    assert.deepEqual(payload, {login: 'maria', iat: NOW, exp: NOW + 1000});
});

test('signToken returns a string with three parts', function(){
    const token = signToken(createPayload('maria', NOW, TTL), SECRET);
    assert.equal(typeof token, 'string');
    assert.equal(token.split('.').length, 3);
});

test('signToken gives same token for the same input', function(){
    const payload = createPayload('maria', NOW, TTL);
    const first = signToken(payload, SECRET);
    const second = signToken(payload, SECRET);
    assert.equal(first, second);
});

test('verifyToken returns payload for a valid token', function(){
    const token = signToken(createPayload('maria', NOW, TTL), SECRET);
    const result = verifyToken(token, SECRET, NOW + 10);
    assert.deepEqual(result, {login: 'maria', iat: NOW, exp: NOW + 1000});
});

test('verifyToken returns null when token is expired', function(){
    const token = signToken(createPayload('maria', NOW, TTL), SECRET);
    const atExp = verifyToken(token, SECRET, NOW + 1000);
    const afterExp = verifyToken(token, SECRET, NOW + 1001);
    assert.equal(atExp, null);
    assert.equal(afterExp, null);    
});

test('verifyToken returns null for a wrong secret', function(){
    const token = signToken(createPayload('maria', NOW, TTL), SECRET);
    const result = verifyToken(token, 'another-secret', NOW + 10);
    assert.equal(result, null);
});

test('verifyToken returns null when payload was changed', function(){
    const token = signToken(createPayload('maria', NOW, TTL), SECRET);
    const parts = token.split('.');
    const fakePayload = { login: 'admin', iat: NOW, exp: NOW + 1000 };
    parts[1] = Buffer.from(JSON.stringify(fakePayload)).toString('base64url');
    const fakeToken = parts.join('.');
    const result = verifyToken(fakeToken, SECRET, NOW + 10);
    assert.equal(result, null);
});

test('verifyToken returns null for malformed tokens', function(){
    const badTokens = ['', 'abc', 'a.b', 'a.b.b', null, undefined, 123];
    for (const badToken of badTokens){
        const result = verifyToken(badToken, SECRET, NOW);
        assert.equal(result, null, 'expected null for: ' + String(badToken));
    }
});
