import crypto from 'node:crypto';

function encode(obj){
    return Buffer.from(JSON.stringify(obj)).toString('base64url');
}

function createSignature(data, secret){
    return crypto.createHmac('sha256', secret).update(data).digest('base64url');
}

export function createPayload(login, nowInSeconds, ttlSeconds){
    return {login: login, iat: nowInSeconds, exp: nowInSeconds + ttlSeconds};
}

export function signToken(payload, secret){
    const head = encode({alg: 'HS256', typ: 'JWT'});
    const body = encode(payload);
    const signature = createSignature(head + '.' + body, secret);
    return head + '.' + body + '.' + signature;
}

export function verifyToken(token, secret, nowInSeconds){
    if (typeof token !== 'string'){
        return null;
    }

    const parts = token.split('.');
    if (parts.length !== 3){
        return null;
    }

    const expected = createSignature(parts[0] + '.' + parts[1], secret);
    const given = Buffer.from(parts[2]);
    const wanted = Buffer.from(expected);
    if (given.length !== wanted.length || !crypto.timingSafeEqual(given, wanted)){
        return null;
    }

    let payload;
    try{
        payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
    } catch(err){
        return null;
    }

    if (typeof payload.exp !== 'number' || payload.exp <= nowInSeconds){
        return null;
    }

    return payload;
}
