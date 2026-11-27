import sodium from 'libsodium-wrappers-sumo';
import { beforeAll, expect, test } from 'vitest';

beforeAll(async () => {
  await sodium.ready;
});

// draft-irtf-cfrg-xchacha-03, A.3.1. A AD contém bytes que não são UTF-8 válido.
const plaintext =
  '4c616469657320616e642047656e746c656d656e206f662074686520636c6173' +
  '73206f66202739393a204966204920636f756c64206f6666657220796f75206f' +
  '6e6c79206f6e652074697020666f7220746865206675747572652c2073756e73' +
  '637265656e20776f756c642062652069742e';
const aad = '50515253c0c1c2c3c4c5c6c7';
const key = '808182838485868788898a8b8c8d8e8f909192939495969798999a9b9c9d9e9f';
const nonce = '404142434445464748494a4b4c4d4e4f5051525354555657';
const sealed =
  'bd6d179d3e83d43b9576579493c0e939572a1700252bfaccbed2902c21396cbb' +
  '731c7f1b0b4aa6440bf3a82f4eda7e39ae64c6708c54c216cb96b72e1213b452' +
  '2f8c9ba40db5d945b11b69b982c1bb9e3f3fac2bc369488f76b2383565d3fff9' +
  '21f9664c97637da9768812f615c68b13b52e' +
  'c0875924c1c7987947deafd8780acf49';

test('XChaCha20-Poly1305 reproduz o ciphertext e a tag do IETF', () => {
  const cipher = sodium.crypto_aead_xchacha20poly1305_ietf_encrypt(
    sodium.from_hex(plaintext),
    sodium.from_hex(aad),
    null,
    sodium.from_hex(nonce),
    sodium.from_hex(key),
  );
  expect(sodium.to_hex(cipher)).toBe(sealed);
});

test('XChaCha20-Poly1305 abre o vetor conhecido', () => {
  const message = sodium.crypto_aead_xchacha20poly1305_ietf_decrypt(
    null,
    sodium.from_hex(sealed),
    sodium.from_hex(aad),
    sodium.from_hex(nonce),
    sodium.from_hex(key),
  );
  expect(sodium.to_hex(message)).toBe(plaintext);
});

test.each([
  ['AAD', sealed, '51515253c0c1c2c3c4c5c6c7'],
  ['ciphertext', '00' + sealed.slice(2), aad],
  ['tag truncada', sealed.slice(0, -2), aad],
])('XChaCha20-Poly1305 rejeita %s alterado', (_case, cipher, context) => {
  expect(() =>
    sodium.crypto_aead_xchacha20poly1305_ietf_decrypt(
      null,
      sodium.from_hex(cipher),
      sodium.from_hex(context),
      sodium.from_hex(nonce),
      sodium.from_hex(key),
    ),
  ).toThrow();
});

test('Argon2id coincide com a referência independente do Node para 64 MiB, t=3, p=1', () => {
  const derived = sodium.crypto_pwhash(
    32,
    sodium.from_string('Legado KAT'),
    sodium.from_hex('000102030405060708090a0b0c0d0e0f'),
    3,
    64 * 1024 * 1024,
    sodium.crypto_pwhash_ALG_ARGON2ID13,
  );
  expect(sodium.to_hex(derived)).toBe(
    '8422abb59b535c7ce44ff23a35e03aad9b974c69471cb172dbb2340239911381',
  );
});

test('crypto_kdf coincide com a referência BLAKE2b de Python para um contexto de 8 bytes', () => {
  const master = Uint8Array.from({ length: 32 }, (_, i) => i);
  expect(
    sodium.to_hex(sodium.crypto_kdf_derive_from_key(32, 0, 'LVmeta01', master)),
  ).toBe('a921dd9f91b868128141cf00045c33b4b284344af80a39e00f29b31dc36f82d3');
});

test('o CSPRNG fornece a quantidade de bytes solicitada', () => {
  expect(sodium.randombytes_buf(32)).toHaveLength(32);
});
