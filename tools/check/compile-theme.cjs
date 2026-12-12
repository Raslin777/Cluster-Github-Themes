/* The theme compiler of idv7lol (packages theme-compiler, theme-schema, theme-engine and
 * vehicle-signals of https://github.com/ALMSTRA/idv7lol at commit 6ea6e491fab2290e7e73b76d18f685b81f2c819a),
 * Copyright (C) 2026 idv7lol contributors, GNU General Public License version 3 or later,
 * with zod 4.6.7, Copyright (c) 2025 Colin McDonnell, MIT License, made into one file for My Cluster.
 * Source of this file: tools/compiler in projects/My-Cluster of
 * https://github.com/Raslin777/mgu-private-apps and the idv7lol commit above. No warranty. */
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// tools/compiler/cli.js
var cli_exports = {};
__export(cli_exports, {
  compileFile: () => compileFile,
  decodePicture: () => decodePicture
});
module.exports = __toCommonJS(cli_exports);
var import_node_fs = require("node:fs");
var import_node_path = require("node:path");
var import_node_zlib2 = require("node:zlib");

// .cache/idv7lol/packages/theme-compiler/src/font/png.ts
var import_node_zlib = require("node:zlib");
var SIG = [137, 80, 78, 71, 13, 10, 26, 10];
function decodePng(buf) {
  for (let i = 0; i < 8; i++) if (buf[i] !== SIG[i]) throw new Error("Not a PNG file");
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  let p = 8;
  let width = 0;
  let height = 0;
  let depth = 0;
  let colorType = 0;
  let interlace = 0;
  const idat = [];
  let palette = null;
  let trns = null;
  while (p < buf.length) {
    const len = dv.getUint32(p);
    const type = String.fromCharCode(buf[p + 4], buf[p + 5], buf[p + 6], buf[p + 7]);
    const data = buf.subarray(p + 8, p + 8 + len);
    if (type === "IHDR") {
      width = dv.getUint32(p + 8);
      height = dv.getUint32(p + 12);
      depth = buf[p + 16];
      colorType = buf[p + 17];
      interlace = buf[p + 20];
    } else if (type === "PLTE") palette = data;
    else if (type === "tRNS") trns = data;
    else if (type === "IDAT") idat.push(data);
    else if (type === "IEND") break;
    p += 12 + len;
  }
  if (depth !== 8) throw new Error(`PNG bit depth ${depth} is not supported (use 8-bit)`);
  if (interlace !== 0) throw new Error("Interlaced PNGs are not supported");
  const channels = colorType === 0 ? 1 : colorType === 2 ? 3 : colorType === 3 ? 1 : colorType === 4 ? 2 : 4;
  const total = idat.reduce((a, c) => a + c.length, 0);
  const z2 = new Uint8Array(total);
  let o = 0;
  for (const c of idat) {
    z2.set(c, o);
    o += c.length;
  }
  const raw = new Uint8Array((0, import_node_zlib.inflateSync)(z2));
  const stride = width * channels;
  const out = new Uint8Array(width * height * 4);
  const prev = new Uint8Array(stride);
  const cur = new Uint8Array(stride);
  let rp = 0;
  for (let y = 0; y < height; y++) {
    const filter = raw[rp++];
    for (let x = 0; x < stride; x++) {
      const a = x >= channels ? cur[x - channels] : 0;
      const b = prev[x];
      const c = x >= channels ? prev[x - channels] : 0;
      const v = raw[rp + x];
      let val;
      switch (filter) {
        case 0:
          val = v;
          break;
        case 1:
          val = v + a;
          break;
        case 2:
          val = v + b;
          break;
        case 3:
          val = v + (a + b >> 1);
          break;
        case 4: {
          const pp = a + b - c;
          const pa = Math.abs(pp - a);
          const pb = Math.abs(pp - b);
          const pc = Math.abs(pp - c);
          val = v + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c);
          break;
        }
        default:
          throw new Error(`Bad PNG filter ${filter}`);
      }
      cur[x] = val & 255;
    }
    rp += stride;
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const s = x * channels;
      switch (colorType) {
        case 0:
          out[i] = out[i + 1] = out[i + 2] = cur[s];
          out[i + 3] = 255;
          break;
        case 2:
          out[i] = cur[s];
          out[i + 1] = cur[s + 1];
          out[i + 2] = cur[s + 2];
          out[i + 3] = 255;
          break;
        case 3: {
          const idx = cur[s];
          out[i] = palette?.[idx * 3] ?? 0;
          out[i + 1] = palette?.[idx * 3 + 1] ?? 0;
          out[i + 2] = palette?.[idx * 3 + 2] ?? 0;
          out[i + 3] = trns && idx < trns.length ? trns[idx] : 255;
          break;
        }
        case 4:
          out[i] = out[i + 1] = out[i + 2] = cur[s];
          out[i + 3] = cur[s + 1];
          break;
        default:
          out[i] = cur[s];
          out[i + 1] = cur[s + 1];
          out[i + 2] = cur[s + 2];
          out[i + 3] = cur[s + 3];
      }
    }
    prev.set(cur);
  }
  return { width, height, rgba: out };
}
var CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 3988292384 ^ c >>> 1 : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

// tools/compiler/node_modules/zod/v4/classic/external.js
var external_exports = {};
__export(external_exports, {
  $brand: () => $brand,
  $input: () => $input,
  $output: () => $output,
  INVALID: () => INVALID,
  NEVER: () => NEVER,
  TimePrecision: () => TimePrecision,
  ZodAny: () => ZodAny,
  ZodArray: () => ZodArray,
  ZodBase64: () => ZodBase64,
  ZodBase64URL: () => ZodBase64URL,
  ZodBigInt: () => ZodBigInt,
  ZodBigIntFormat: () => ZodBigIntFormat,
  ZodBoolean: () => ZodBoolean,
  ZodCIDRv4: () => ZodCIDRv4,
  ZodCIDRv6: () => ZodCIDRv6,
  ZodCUID: () => ZodCUID,
  ZodCUID2: () => ZodCUID2,
  ZodCatch: () => ZodCatch,
  ZodCodec: () => ZodCodec,
  ZodCompileAsyncError: () => ZodCompileAsyncError,
  ZodCompileUnsupportedError: () => ZodCompileUnsupportedError,
  ZodCreditCard: () => ZodCreditCard,
  ZodCustom: () => ZodCustom,
  ZodCustomStringFormat: () => ZodCustomStringFormat,
  ZodDate: () => ZodDate,
  ZodDefault: () => ZodDefault,
  ZodDiscriminatedUnion: () => ZodDiscriminatedUnion,
  ZodE164: () => ZodE164,
  ZodEmail: () => ZodEmail,
  ZodEmoji: () => ZodEmoji,
  ZodEnum: () => ZodEnum,
  ZodError: () => ZodError,
  ZodExactOptional: () => ZodExactOptional,
  ZodFile: () => ZodFile,
  ZodFirstPartyTypeKind: () => ZodFirstPartyTypeKind,
  ZodFunction: () => ZodFunction,
  ZodGUID: () => ZodGUID,
  ZodIBAN: () => ZodIBAN,
  ZodIPv4: () => ZodIPv4,
  ZodIPv6: () => ZodIPv6,
  ZodISODate: () => ZodISODate,
  ZodISODateTime: () => ZodISODateTime,
  ZodISODuration: () => ZodISODuration,
  ZodISOTime: () => ZodISOTime,
  ZodInstanceOf: () => ZodInstanceOf,
  ZodIntersection: () => ZodIntersection,
  ZodIssueCode: () => ZodIssueCode,
  ZodJWT: () => ZodJWT,
  ZodKSUID: () => ZodKSUID,
  ZodLazy: () => ZodLazy,
  ZodLiteral: () => ZodLiteral,
  ZodMAC: () => ZodMAC,
  ZodMap: () => ZodMap,
  ZodNaN: () => ZodNaN,
  ZodNanoID: () => ZodNanoID,
  ZodNever: () => ZodNever,
  ZodNonOptional: () => ZodNonOptional,
  ZodNull: () => ZodNull,
  ZodNullable: () => ZodNullable,
  ZodNumber: () => ZodNumber,
  ZodNumberFormat: () => ZodNumberFormat,
  ZodObject: () => ZodObject,
  ZodOptional: () => ZodOptional,
  ZodPipe: () => ZodPipe,
  ZodPrefault: () => ZodPrefault,
  ZodPreprocess: () => ZodPreprocess,
  ZodPromise: () => ZodPromise,
  ZodReadonly: () => ZodReadonly,
  ZodRealError: () => ZodRealError,
  ZodRecord: () => ZodRecord,
  ZodSet: () => ZodSet,
  ZodString: () => ZodString,
  ZodStringFormat: () => ZodStringFormat,
  ZodSuccess: () => ZodSuccess,
  ZodSymbol: () => ZodSymbol,
  ZodTemplateLiteral: () => ZodTemplateLiteral,
  ZodTransform: () => ZodTransform,
  ZodTuple: () => ZodTuple,
  ZodType: () => ZodType,
  ZodULID: () => ZodULID,
  ZodURL: () => ZodURL,
  ZodUUID: () => ZodUUID,
  ZodUndefined: () => ZodUndefined,
  ZodUnion: () => ZodUnion,
  ZodUnknown: () => ZodUnknown,
  ZodVoid: () => ZodVoid,
  ZodXID: () => ZodXID,
  ZodXor: () => ZodXor,
  _ZodString: () => _ZodString,
  _default: () => _default2,
  _function: () => _function,
  any: () => any,
  array: () => array,
  base64: () => base642,
  base64url: () => base64url2,
  bigint: () => bigint2,
  boolean: () => boolean2,
  catch: () => _catch2,
  check: () => check,
  cidrv4: () => cidrv42,
  cidrv6: () => cidrv62,
  clone: () => clone,
  codec: () => codec,
  coerce: () => coerce_exports,
  compile: () => compile,
  config: () => config,
  core: () => core_exports2,
  creditCard: () => creditCard2,
  cuid: () => cuid3,
  cuid2: () => cuid22,
  currencyCode: () => currencyCode2,
  custom: () => custom,
  date: () => date2,
  decode: () => decode2,
  decodeAsync: () => decodeAsync2,
  deepPartial: () => deepPartial,
  describe: () => describe2,
  discriminatedUnion: () => discriminatedUnion,
  e164: () => e1642,
  email: () => email2,
  emoji: () => emoji2,
  encode: () => encode2,
  encodeAsync: () => encodeAsync2,
  endsWith: () => _endsWith,
  enum: () => _enum2,
  exactOptional: () => exactOptional,
  file: () => file,
  flattenError: () => flattenError,
  float32: () => float32,
  float64: () => float64,
  formatError: () => formatError,
  fromJSONSchema: () => fromJSONSchema,
  function: () => _function,
  getDiscriminatedOption: () => getDiscriminatedOption,
  getErrorMap: () => getErrorMap,
  globalRegistry: () => globalRegistry,
  gt: () => _gt,
  gte: () => _gte,
  guid: () => guid2,
  hash: () => hash,
  hex: () => hex2,
  hostname: () => hostname2,
  httpUrl: () => httpUrl,
  iban: () => iban2,
  includes: () => _includes,
  input: () => input,
  instanceof: () => _instanceof,
  int: () => int,
  int32: () => int32,
  int64: () => int64,
  intersection: () => intersection,
  invertCodec: () => invertCodec,
  ipv4: () => ipv42,
  ipv6: () => ipv62,
  iso: () => iso_exports,
  json: () => json,
  jwt: () => jwt,
  keyof: () => keyof,
  ksuid: () => ksuid2,
  lazy: () => lazy,
  length: () => _length,
  literal: () => literal,
  locales: () => zod_locales_exports,
  looseObject: () => looseObject,
  looseRecord: () => looseRecord,
  lowercase: () => _lowercase,
  lt: () => _lt,
  lte: () => _lte,
  mac: () => mac2,
  map: () => map,
  maxLength: () => _maxLength,
  maxSize: () => _maxSize,
  memoizer: () => memoizer,
  meta: () => meta2,
  mime: () => _mime,
  minLength: () => _minLength,
  minSize: () => _minSize,
  multipleOf: () => _multipleOf,
  nan: () => nan,
  nanoid: () => nanoid2,
  nativeEnum: () => nativeEnum,
  negative: () => _negative,
  never: () => never,
  nonnegative: () => _nonnegative,
  nonoptional: () => nonoptional,
  nonpositive: () => _nonpositive,
  normalize: () => _normalize,
  null: () => _null3,
  nullable: () => nullable,
  nullish: () => nullish2,
  number: () => number2,
  object: () => object,
  optional: () => optional,
  output: () => output,
  overwrite: () => _overwrite,
  parse: () => parse2,
  parseAsync: () => parseAsync2,
  partialRecord: () => partialRecord,
  pipe: () => pipe,
  positive: () => _positive,
  prefault: () => prefault,
  preprocess: () => preprocess,
  prettifyError: () => prettifyError,
  promise: () => promise,
  properties: () => _properties,
  property: () => _property,
  readonly: () => readonly,
  record: () => record,
  refine: () => refine,
  regex: () => _regex,
  regexes: () => regexes_exports,
  registry: () => registry,
  safeDecode: () => safeDecode2,
  safeDecodeAsync: () => safeDecodeAsync2,
  safeEncode: () => safeEncode2,
  safeEncodeAsync: () => safeEncodeAsync2,
  safeParse: () => safeParse2,
  safeParseAsync: () => safeParseAsync2,
  set: () => set,
  setErrorMap: () => setErrorMap,
  size: () => _size,
  slugify: () => _slugify,
  startsWith: () => _startsWith,
  strictObject: () => strictObject,
  string: () => string2,
  stringFormat: () => stringFormat,
  stringbool: () => stringbool,
  success: () => success,
  superRefine: () => superRefine,
  symbol: () => symbol,
  templateLiteral: () => templateLiteral,
  toJSONSchema: () => toJSONSchema,
  toLowerCase: () => _toLowerCase,
  toUpperCase: () => _toUpperCase,
  toZod: () => toZod,
  transform: () => transform,
  treeifyError: () => treeifyError,
  trim: () => _trim,
  tuple: () => tuple,
  uint32: () => uint32,
  uint64: () => uint64,
  ulid: () => ulid2,
  undefined: () => _undefined3,
  union: () => union,
  unknown: () => unknown,
  uppercase: () => _uppercase,
  url: () => url,
  util: () => util_exports,
  uuid: () => uuid2,
  uuidv4: () => uuidv4,
  uuidv6: () => uuidv6,
  uuidv7: () => uuidv7,
  validate: () => validate,
  validateAsync: () => validateAsync,
  void: () => _void2,
  withParser: () => withParser,
  xid: () => xid2,
  xor: () => xor
});

// tools/compiler/node_modules/zod/v4/core/index.js
var core_exports2 = {};
__export(core_exports2, {
  $ZodAny: () => $ZodAny,
  $ZodArray: () => $ZodArray,
  $ZodAsyncError: () => $ZodAsyncError,
  $ZodBase64: () => $ZodBase64,
  $ZodBase64URL: () => $ZodBase64URL,
  $ZodBigInt: () => $ZodBigInt,
  $ZodBigIntFormat: () => $ZodBigIntFormat,
  $ZodBoolean: () => $ZodBoolean,
  $ZodCIDRv4: () => $ZodCIDRv4,
  $ZodCIDRv6: () => $ZodCIDRv6,
  $ZodCUID: () => $ZodCUID,
  $ZodCUID2: () => $ZodCUID2,
  $ZodCatch: () => $ZodCatch,
  $ZodCheck: () => $ZodCheck,
  $ZodCheckBigIntFormat: () => $ZodCheckBigIntFormat,
  $ZodCheckEndsWith: () => $ZodCheckEndsWith,
  $ZodCheckGreaterThan: () => $ZodCheckGreaterThan,
  $ZodCheckIncludes: () => $ZodCheckIncludes,
  $ZodCheckLengthEquals: () => $ZodCheckLengthEquals,
  $ZodCheckLessThan: () => $ZodCheckLessThan,
  $ZodCheckLowerCase: () => $ZodCheckLowerCase,
  $ZodCheckMaxLength: () => $ZodCheckMaxLength,
  $ZodCheckMaxSize: () => $ZodCheckMaxSize,
  $ZodCheckMimeType: () => $ZodCheckMimeType,
  $ZodCheckMinLength: () => $ZodCheckMinLength,
  $ZodCheckMinSize: () => $ZodCheckMinSize,
  $ZodCheckMultipleOf: () => $ZodCheckMultipleOf,
  $ZodCheckNumberFormat: () => $ZodCheckNumberFormat,
  $ZodCheckOverwrite: () => $ZodCheckOverwrite,
  $ZodCheckProperties: () => $ZodCheckProperties,
  $ZodCheckProperty: () => $ZodCheckProperty,
  $ZodCheckRegex: () => $ZodCheckRegex,
  $ZodCheckSizeEquals: () => $ZodCheckSizeEquals,
  $ZodCheckStartsWith: () => $ZodCheckStartsWith,
  $ZodCheckStringFormat: () => $ZodCheckStringFormat,
  $ZodCheckUpperCase: () => $ZodCheckUpperCase,
  $ZodCodec: () => $ZodCodec,
  $ZodCreditCard: () => $ZodCreditCard,
  $ZodCustom: () => $ZodCustom,
  $ZodCustomStringFormat: () => $ZodCustomStringFormat,
  $ZodCyclicError: () => $ZodCyclicError,
  $ZodDate: () => $ZodDate,
  $ZodDefault: () => $ZodDefault,
  $ZodDiscriminatedUnion: () => $ZodDiscriminatedUnion,
  $ZodE164: () => $ZodE164,
  $ZodEmail: () => $ZodEmail,
  $ZodEmoji: () => $ZodEmoji,
  $ZodEncodeError: () => $ZodEncodeError,
  $ZodEnum: () => $ZodEnum,
  $ZodError: () => $ZodError,
  $ZodExactOptional: () => $ZodExactOptional,
  $ZodFile: () => $ZodFile,
  $ZodFunction: () => $ZodFunction,
  $ZodGUID: () => $ZodGUID,
  $ZodIBAN: () => $ZodIBAN,
  $ZodIPv4: () => $ZodIPv4,
  $ZodIPv6: () => $ZodIPv6,
  $ZodISODate: () => $ZodISODate,
  $ZodISODateTime: () => $ZodISODateTime,
  $ZodISODuration: () => $ZodISODuration,
  $ZodISOTime: () => $ZodISOTime,
  $ZodIntersection: () => $ZodIntersection,
  $ZodJWT: () => $ZodJWT,
  $ZodKSUID: () => $ZodKSUID,
  $ZodLazy: () => $ZodLazy,
  $ZodLiteral: () => $ZodLiteral,
  $ZodMAC: () => $ZodMAC,
  $ZodMap: () => $ZodMap,
  $ZodNaN: () => $ZodNaN,
  $ZodNanoID: () => $ZodNanoID,
  $ZodNever: () => $ZodNever,
  $ZodNonOptional: () => $ZodNonOptional,
  $ZodNull: () => $ZodNull,
  $ZodNullable: () => $ZodNullable,
  $ZodNumber: () => $ZodNumber,
  $ZodNumberFormat: () => $ZodNumberFormat,
  $ZodObject: () => $ZodObject,
  $ZodObjectJIT: () => $ZodObjectJIT,
  $ZodOptional: () => $ZodOptional,
  $ZodPipe: () => $ZodPipe,
  $ZodPrefault: () => $ZodPrefault,
  $ZodPreprocess: () => $ZodPreprocess,
  $ZodPromise: () => $ZodPromise,
  $ZodReadonly: () => $ZodReadonly,
  $ZodRealError: () => $ZodRealError,
  $ZodRecord: () => $ZodRecord,
  $ZodRegistry: () => $ZodRegistry,
  $ZodSet: () => $ZodSet,
  $ZodString: () => $ZodString,
  $ZodStringFormat: () => $ZodStringFormat,
  $ZodSuccess: () => $ZodSuccess,
  $ZodSymbol: () => $ZodSymbol,
  $ZodTemplateLiteral: () => $ZodTemplateLiteral,
  $ZodTransform: () => $ZodTransform,
  $ZodTuple: () => $ZodTuple,
  $ZodType: () => $ZodType,
  $ZodULID: () => $ZodULID,
  $ZodURL: () => $ZodURL,
  $ZodUUID: () => $ZodUUID,
  $ZodUndefined: () => $ZodUndefined,
  $ZodUnion: () => $ZodUnion,
  $ZodUnknown: () => $ZodUnknown,
  $ZodVoid: () => $ZodVoid,
  $ZodXID: () => $ZodXID,
  $ZodXor: () => $ZodXor,
  $brand: () => $brand,
  $constructor: () => $constructor,
  $input: () => $input,
  $output: () => $output,
  Doc: () => Doc,
  INVALID: () => INVALID,
  JSONSchema: () => json_schema_exports,
  JSONSchemaGenerator: () => JSONSchemaGenerator,
  NEVER: () => NEVER,
  TimePrecision: () => TimePrecision,
  URL_BAD_FORMAT: () => URL_BAD_FORMAT,
  URL_UNPARSEABLE: () => URL_UNPARSEABLE,
  ZodCompileAsyncError: () => ZodCompileAsyncError,
  ZodCompileUnsupportedError: () => ZodCompileUnsupportedError,
  _any: () => _any,
  _array: () => _array,
  _base64: () => _base64,
  _base64url: () => _base64url,
  _bigint: () => _bigint,
  _boolean: () => _boolean,
  _catch: () => _catch,
  _check: () => _check,
  _cidrv4: () => _cidrv4,
  _cidrv6: () => _cidrv6,
  _coercedBigint: () => _coercedBigint,
  _coercedBoolean: () => _coercedBoolean,
  _coercedDate: () => _coercedDate,
  _coercedNumber: () => _coercedNumber,
  _coercedString: () => _coercedString,
  _creditCard: () => _creditCard,
  _cuid: () => _cuid,
  _cuid2: () => _cuid2,
  _custom: () => _custom,
  _date: () => _date,
  _decode: () => _decode,
  _decodeAsync: () => _decodeAsync,
  _default: () => _default,
  _discriminatedUnion: () => _discriminatedUnion,
  _e164: () => _e164,
  _email: () => _email,
  _emoji: () => _emoji2,
  _encode: () => _encode,
  _encodeAsync: () => _encodeAsync,
  _endsWith: () => _endsWith,
  _enum: () => _enum,
  _file: () => _file,
  _float32: () => _float32,
  _float64: () => _float64,
  _gt: () => _gt,
  _gte: () => _gte,
  _guid: () => _guid,
  _iban: () => _iban,
  _includes: () => _includes,
  _int: () => _int,
  _int32: () => _int32,
  _int64: () => _int64,
  _intersection: () => _intersection,
  _ipv4: () => _ipv4,
  _ipv6: () => _ipv6,
  _isoDate: () => _isoDate,
  _isoDateTime: () => _isoDateTime,
  _isoDuration: () => _isoDuration,
  _isoTime: () => _isoTime,
  _jwt: () => _jwt,
  _ksuid: () => _ksuid,
  _lazy: () => _lazy,
  _length: () => _length,
  _literal: () => _literal,
  _lowercase: () => _lowercase,
  _lt: () => _lt,
  _lte: () => _lte,
  _mac: () => _mac,
  _map: () => _map,
  _max: () => _lte,
  _maxLength: () => _maxLength,
  _maxSize: () => _maxSize,
  _mime: () => _mime,
  _min: () => _gte,
  _minLength: () => _minLength,
  _minSize: () => _minSize,
  _multipleOf: () => _multipleOf,
  _nan: () => _nan,
  _nanoid: () => _nanoid,
  _nativeEnum: () => _nativeEnum,
  _negative: () => _negative,
  _never: () => _never,
  _nonnegative: () => _nonnegative,
  _nonoptional: () => _nonoptional,
  _nonpositive: () => _nonpositive,
  _normalize: () => _normalize,
  _null: () => _null2,
  _nullable: () => _nullable,
  _number: () => _number,
  _optional: () => _optional,
  _overwrite: () => _overwrite,
  _parse: () => _parse,
  _parseAsync: () => _parseAsync,
  _pipe: () => _pipe,
  _positive: () => _positive,
  _promise: () => _promise,
  _properties: () => _properties,
  _property: () => _property,
  _readonly: () => _readonly,
  _record: () => _record,
  _refine: () => _refine,
  _regex: () => _regex,
  _safeDecode: () => _safeDecode,
  _safeDecodeAsync: () => _safeDecodeAsync,
  _safeEncode: () => _safeEncode,
  _safeEncodeAsync: () => _safeEncodeAsync,
  _safeParse: () => _safeParse,
  _safeParseAsync: () => _safeParseAsync,
  _set: () => _set,
  _size: () => _size,
  _slugify: () => _slugify,
  _startsWith: () => _startsWith,
  _string: () => _string,
  _stringFormat: () => _stringFormat,
  _stringbool: () => _stringbool,
  _success: () => _success,
  _superRefine: () => _superRefine,
  _symbol: () => _symbol,
  _templateLiteral: () => _templateLiteral,
  _toLowerCase: () => _toLowerCase,
  _toUpperCase: () => _toUpperCase,
  _transform: () => _transform,
  _trim: () => _trim,
  _tuple: () => _tuple,
  _uint32: () => _uint32,
  _uint64: () => _uint64,
  _ulid: () => _ulid,
  _undefined: () => _undefined2,
  _union: () => _union,
  _unknown: () => _unknown,
  _uppercase: () => _uppercase,
  _url: () => _url,
  _uuid: () => _uuid,
  _uuidv4: () => _uuidv4,
  _uuidv6: () => _uuidv6,
  _uuidv7: () => _uuidv7,
  _void: () => _void,
  _xid: () => _xid,
  _xor: () => _xor,
  base64Charset: () => base64Charset,
  base64urlCharset: () => base64urlCharset,
  canParseURL: () => canParseURL,
  clone: () => clone,
  compile: () => compile,
  compileFn: () => compileFn,
  config: () => config,
  createStandardJSONSchemaMethod: () => createStandardJSONSchemaMethod,
  createToJSONSchemaMethod: () => createToJSONSchemaMethod,
  decode: () => decode,
  decodeAsync: () => decodeAsync,
  describe: () => describe,
  encode: () => encode,
  encodeAsync: () => encodeAsync,
  extractDefs: () => extractDefs,
  finalize: () => finalize,
  flattenError: () => flattenError,
  formatError: () => formatError,
  getDiscriminatedOption: () => getDiscriminatedOption,
  globalConfig: () => globalConfig,
  globalRegistry: () => globalRegistry,
  handleUnrepresentable: () => handleUnrepresentable,
  initializeContext: () => initializeContext,
  isBackEdge: () => isBackEdge,
  isRecursiveSchema: () => isRecursiveSchema,
  isValidBase64: () => isValidBase64,
  isValidBase64URL: () => isValidBase64URL,
  isValidCIDRv6: () => isValidCIDRv6,
  isValidCreditCard: () => isValidCreditCard,
  isValidIBAN: () => isValidIBAN,
  isValidIPv6: () => isValidIPv6,
  isValidJWT: () => isValidJWT,
  locales: () => zod_locales_exports,
  memoizer: () => memoizer,
  mergeValues: () => mergeValues,
  meta: () => meta,
  parse: () => parse,
  parseAsync: () => parseAsync,
  parseURLObject: () => parseURLObject,
  prettifyError: () => prettifyError,
  process: () => processSchema,
  processSchema: () => processSchema,
  regexes: () => regexes_exports,
  registry: () => registry,
  safeDecode: () => safeDecode,
  safeDecodeAsync: () => safeDecodeAsync,
  safeEncode: () => safeEncode,
  safeEncodeAsync: () => safeEncodeAsync,
  safeParse: () => safeParse,
  safeParseAsync: () => safeParseAsync,
  standardProps: () => standardProps,
  stripTabAndNewline: () => stripTabAndNewline,
  toDotPath: () => toDotPath,
  toJSONSchema: () => toJSONSchema,
  toZod: () => toZod,
  treeifyError: () => treeifyError,
  urlHostnameOk: () => urlHostnameOk,
  urlProtocolOk: () => urlProtocolOk,
  util: () => util_exports,
  validate: () => validate,
  validateAsync: () => validateAsync,
  validateURL: () => validateURL,
  version: () => version,
  withParser: () => withParser
});

// tools/compiler/node_modules/zod/v4/core/util.js
var util_exports = {};
__export(util_exports, {
  BIGINT_FORMAT_RANGES: () => BIGINT_FORMAT_RANGES,
  CONSTANT_CATCH: () => CONSTANT_CATCH,
  Class: () => Class,
  NUMBER_FORMAT_RANGES: () => NUMBER_FORMAT_RANGES,
  aborted: () => aborted,
  allowsEval: () => allowsEval,
  assert: () => assert,
  assertEqual: () => assertEqual,
  assertIs: () => assertIs,
  assertNever: () => assertNever,
  assertNotEqual: () => assertNotEqual,
  assignProp: () => assignProp,
  attachSchema: () => attachSchema,
  base64ToUint8Array: () => base64ToUint8Array,
  base64urlToUint8Array: () => base64urlToUint8Array,
  cached: () => cached,
  captureStackTrace: () => captureStackTrace,
  cleanEnum: () => cleanEnum,
  cleanRegex: () => cleanRegex,
  clone: () => clone,
  cloneDef: () => cloneDef,
  codePointLength: () => codePointLength,
  constantCatch: () => constantCatch,
  createTransparentProxy: () => createTransparentProxy,
  defineLazy: () => defineLazy,
  defineLazyInternal: () => defineLazyInternal,
  derived: () => derived,
  esc: () => esc,
  escapeRegex: () => escapeRegex,
  explicitlyAborted: () => explicitlyAborted,
  extend: () => extend,
  finalizeIssue: () => finalizeIssue,
  floatSafeRemainder: () => floatSafeRemainder,
  getElementAtPath: () => getElementAtPath,
  getEnumValues: () => getEnumValues,
  getLengthableOrigin: () => getLengthableOrigin,
  getParsedType: () => getParsedType,
  getSizableOrigin: () => getSizableOrigin,
  hexToUint8Array: () => hexToUint8Array,
  hide: () => hide,
  installLazyProp: () => installLazyProp,
  isObject: () => isObject,
  isPlainObject: () => isPlainObject,
  issue: () => issue,
  joinValues: () => joinValues,
  jsonStringifyReplacer: () => jsonStringifyReplacer,
  members: () => members,
  merge: () => merge,
  mergeDefs: () => mergeDefs,
  normalizeParams: () => normalizeParams,
  nullish: () => nullish,
  numKeys: () => numKeys,
  objectClone: () => objectClone,
  omit: () => omit,
  optionalKeys: () => optionalKeys,
  own: () => own,
  parsedType: () => parsedType,
  partial: () => partial,
  pick: () => pick,
  prefixIssues: () => prefixIssues,
  primitiveTypes: () => primitiveTypes,
  promiseAllObject: () => promiseAllObject,
  propertyKeyTypes: () => propertyKeyTypes,
  randomString: () => randomString,
  rawShape: () => rawShape,
  required: () => required,
  safeExtend: () => safeExtend,
  shallowClone: () => shallowClone,
  sizeCaps: () => sizeCaps,
  slugify: () => slugify,
  stringifyPrimitive: () => stringifyPrimitive,
  toZod: () => toZod,
  uint8ArrayToBase64: () => uint8ArrayToBase64,
  uint8ArrayToBase64url: () => uint8ArrayToBase64url,
  uint8ArrayToHex: () => uint8ArrayToHex,
  unwrapMessage: () => unwrapMessage
});
function assertEqual(val) {
  return val;
}
function assertNotEqual(val) {
  return val;
}
function toZod() {
  return (schema) => schema;
}
function assertIs(_arg) {
}
function assertNever(_x) {
  throw new Error("Unexpected value in exhaustive check");
}
function assert(_) {
}
function getEnumValues(entries) {
  const numericValues = Object.values(entries).filter((v) => typeof v === "number");
  const values = Object.entries(entries).filter(([k, _]) => numericValues.indexOf(+k) === -1).map(([_, v]) => v);
  return values;
}
function joinValues(array2, separator = "|") {
  return array2.map((val) => stringifyPrimitive(val)).join(separator);
}
function jsonStringifyReplacer(_, value) {
  if (typeof value === "bigint")
    return value.toString();
  return value;
}
var Cached = class {
  constructor(getter) {
    this._getter = getter;
    this._value = void 0;
  }
  get value() {
    const getter = this._getter;
    if (getter !== void 0) {
      this._value = getter();
      this._getter = void 0;
    }
    return this._value;
  }
};
function cached(getter) {
  return new Cached(getter);
}
function nullish(input2) {
  return input2 === null || input2 === void 0;
}
function cleanRegex(source) {
  const start = source.startsWith("^") ? 1 : 0;
  const end = source.endsWith("$") ? source.length - 1 : source.length;
  return source.slice(start, end);
}
function floatSafeRemainder(val, step) {
  const ratio = val / step;
  const roundedRatio = Math.round(ratio);
  const tolerance = 4 * Number.EPSILON * Math.max(Math.abs(ratio), 1);
  if (Math.abs(ratio - roundedRatio) < tolerance)
    return 0;
  return ratio - roundedRatio;
}
var EVALUATING = /* @__PURE__ */ Symbol("evaluating");
function defineLazy(object2, key, getter) {
  let value = void 0;
  Object.defineProperty(object2, key, {
    get() {
      if (value === EVALUATING) {
        return void 0;
      }
      if (value === void 0) {
        value = EVALUATING;
        value = getter();
      }
      return value;
    },
    set(v) {
      Object.defineProperty(object2, key, {
        value: v
        // configurable: true,
      });
    },
    configurable: true
  });
}
function objectClone(obj) {
  return Object.create(Object.getPrototypeOf(obj), Object.getOwnPropertyDescriptors(obj));
}
function assignProp(target, prop, value) {
  Object.defineProperty(target, prop, {
    value,
    writable: true,
    enumerable: true,
    configurable: true
  });
}
function rawShape(def) {
  const desc = Object.getOwnPropertyDescriptor(def, "shape");
  return desc?.get ? desc.get.raw : desc?.value;
}
function sourceShape(schema) {
  return rawShape(schema._zod.def) ?? schema._zod.def.shape;
}
function deferProp(target, key, getter) {
  Object.defineProperty(target, key, {
    get() {
      const value = getter();
      assignProp(this, key, value);
      return value;
    },
    enumerable: true,
    configurable: true
  });
}
function putProp(target, key, value) {
  if (key in target)
    assignProp(target, key, value);
  else
    target[key] = value;
}
function mirrorShape(target, source, keys, wrap) {
  const raw = sourceShape(source);
  for (const key of keys) {
    const desc = Object.getOwnPropertyDescriptor(raw, key);
    if (!desc.enumerable)
      continue;
    if (desc.get) {
      deferProp(target, key, () => {
        const value = source._zod.def.shape[key];
        return wrap ? wrap(value, key) : value;
      });
    } else
      putProp(target, key, wrap ? wrap(desc.value, key) : desc.value);
  }
}
function mirrorProps(target, source) {
  for (const key of Reflect.ownKeys(source)) {
    const desc = Object.getOwnPropertyDescriptor(source, key);
    if (!desc.enumerable)
      continue;
    if (desc.get)
      deferProp(target, key, () => source[key]);
    else
      putProp(target, key, desc.value);
  }
}
function mergeDefs(...defs) {
  const mergedDescriptors = {};
  for (const def of defs) {
    const descriptors = Object.getOwnPropertyDescriptors(def);
    Object.assign(mergedDescriptors, descriptors);
  }
  return Object.defineProperties({}, mergedDescriptors);
}
function cloneDef(schema) {
  return mergeDefs(schema._zod.def);
}
function getElementAtPath(obj, path) {
  if (!path)
    return obj;
  return path.reduce((acc, key) => acc?.[key], obj);
}
function promiseAllObject(promisesObj) {
  const keys = Object.keys(promisesObj);
  const promises = keys.map((key) => promisesObj[key]);
  return Promise.all(promises).then((results) => {
    const resolvedObj = {};
    for (let i = 0; i < keys.length; i++) {
      resolvedObj[keys[i]] = results[i];
    }
    return resolvedObj;
  });
}
function randomString(length = 10) {
  const chars = "abcdefghijklmnopqrstuvwxyz";
  let str = "";
  for (let i = 0; i < length; i++) {
    str += chars[Math.floor(Math.random() * chars.length)];
  }
  return str;
}
function esc(str) {
  return JSON.stringify(str);
}
function slugify(input2) {
  return input2.toLowerCase().trim().replace(/[^\w\s-]/g, "").replace(/[\s_-]+/g, "-").replace(/^-+|-+$/g, "");
}
var captureStackTrace = "captureStackTrace" in Error ? Error.captureStackTrace : (..._args) => {
};
function isObject(data) {
  return typeof data === "object" && data !== null && !Array.isArray(data);
}
var allowsEval = /* @__PURE__ */ cached(() => {
  if (globalConfig.jitless) {
    return false;
  }
  if (typeof navigator !== "undefined" && navigator?.userAgent?.includes("Cloudflare")) {
    return false;
  }
  try {
    const F = Function;
    new F("");
    return true;
  } catch (_) {
    return false;
  }
});
function isPlainObject(o) {
  if (isObject(o) === false)
    return false;
  const ctor = o.constructor;
  if (ctor === void 0)
    return true;
  if (typeof ctor !== "function")
    return true;
  const prot = ctor.prototype;
  if (isObject(prot) === false)
    return false;
  if (Object.prototype.hasOwnProperty.call(prot, "isPrototypeOf") === false) {
    return false;
  }
  return true;
}
function shallowClone(o) {
  if (isPlainObject(o))
    return { ...o };
  if (Array.isArray(o))
    return [...o];
  if (o instanceof Map)
    return new Map(o);
  if (o instanceof Set)
    return new Set(o);
  return o;
}
function numKeys(data) {
  let keyCount = 0;
  for (const key in data) {
    if (Object.prototype.hasOwnProperty.call(data, key)) {
      keyCount++;
    }
  }
  return keyCount;
}
var getParsedType = (data) => {
  const t = typeof data;
  switch (t) {
    case "undefined":
      return "undefined";
    case "string":
      return "string";
    case "number":
      return Number.isNaN(data) ? "nan" : "number";
    case "boolean":
      return "boolean";
    case "function":
      return "function";
    case "bigint":
      return "bigint";
    case "symbol":
      return "symbol";
    case "object":
      if (Array.isArray(data)) {
        return "array";
      }
      if (data === null) {
        return "null";
      }
      if (data.then && typeof data.then === "function" && data.catch && typeof data.catch === "function") {
        return "promise";
      }
      if (typeof Map !== "undefined" && data instanceof Map) {
        return "map";
      }
      if (typeof Set !== "undefined" && data instanceof Set) {
        return "set";
      }
      if (typeof Date !== "undefined" && data instanceof Date) {
        return "date";
      }
      if (typeof File !== "undefined" && data instanceof File) {
        return "file";
      }
      return "object";
    default:
      throw new Error(`Unknown data type: ${t}`);
  }
};
var propertyKeyTypes = /* @__PURE__ */ new Set(["string", "number", "symbol"]);
var primitiveTypes = /* @__PURE__ */ new Set([
  "string",
  "number",
  "bigint",
  "boolean",
  "symbol",
  "undefined"
]);
function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function clone(inst, def, params) {
  const cl = new inst._zod.constr(def ?? inst._zod.def);
  if (!def || params?.parent)
    cl._zod.parent = inst;
  return cl;
}
function normalizeParams(_params) {
  const params = _params;
  if (!params)
    return {};
  if (typeof params === "string")
    return { error: () => params };
  if (params?.message !== void 0) {
    if (params?.error !== void 0)
      throw new Error("Cannot specify both `message` and `error` params");
    params.error = params.message;
  }
  delete params.message;
  if (typeof params.error === "string")
    return { ...params, error: () => params.error };
  return params;
}
function createTransparentProxy(getter) {
  let target;
  return new Proxy({}, {
    get(_, prop, receiver) {
      target ?? (target = getter());
      return Reflect.get(target, prop, receiver);
    },
    set(_, prop, value, receiver) {
      target ?? (target = getter());
      return Reflect.set(target, prop, value, receiver);
    },
    has(_, prop) {
      target ?? (target = getter());
      return Reflect.has(target, prop);
    },
    deleteProperty(_, prop) {
      target ?? (target = getter());
      return Reflect.deleteProperty(target, prop);
    },
    ownKeys(_) {
      target ?? (target = getter());
      return Reflect.ownKeys(target);
    },
    getOwnPropertyDescriptor(_, prop) {
      target ?? (target = getter());
      return Reflect.getOwnPropertyDescriptor(target, prop);
    },
    defineProperty(_, prop, descriptor) {
      target ?? (target = getter());
      return Reflect.defineProperty(target, prop, descriptor);
    }
  });
}
function stringifyPrimitive(value) {
  if (typeof value === "bigint")
    return value.toString() + "n";
  if (typeof value === "string")
    return `"${value}"`;
  return `${value}`;
}
function optionalKeys(shape) {
  return Object.keys(shape).filter((k) => {
    return shape[k]._zod.optin !== void 0 && shape[k]._zod.optout === "optional";
  });
}
var NUMBER_FORMAT_RANGES = /* @__PURE__ */ (() => ({
  safeint: [Number.MIN_SAFE_INTEGER, Number.MAX_SAFE_INTEGER],
  int32: [-2147483648, 2147483647],
  uint32: [0, 4294967295],
  float32: [-34028234663852886e22, 34028234663852886e22],
  float64: [-Number.MAX_VALUE, Number.MAX_VALUE]
}))();
var BIGINT_FORMAT_RANGES = {
  int64: [/* @__PURE__ */ BigInt("-9223372036854775808"), /* @__PURE__ */ BigInt("9223372036854775807")],
  uint64: [/* @__PURE__ */ BigInt(0), /* @__PURE__ */ BigInt("18446744073709551615")]
};
function pick(schema, mask) {
  const currDef = schema._zod.def;
  const checks = currDef.checks;
  const hasChecks = checks && checks.length > 0;
  if (hasChecks) {
    throw new Error(".pick() cannot be used on object schemas containing refinements");
  }
  const newShape = {};
  mirrorShape(newShape, schema, maskedKeys(schema, mask));
  return clone(schema, mergeDefs(currDef, { shape: newShape, checks: [] }));
}
function maskedKeys(schema, mask) {
  const raw = sourceShape(schema);
  const keys = [];
  for (const key of Reflect.ownKeys(mask)) {
    if (!Object.getOwnPropertyDescriptor(raw, key)?.enumerable) {
      throw new Error(`Unrecognized key: "${String(key)}"`);
    }
    if (mask[key])
      keys.push(key);
  }
  return keys;
}
function omit(schema, mask) {
  const currDef = schema._zod.def;
  const checks = currDef.checks;
  const hasChecks = checks && checks.length > 0;
  if (hasChecks) {
    throw new Error(".omit() cannot be used on object schemas containing refinements");
  }
  const omitted = new Set(maskedKeys(schema, mask));
  const newShape = {};
  mirrorShape(newShape, schema, Reflect.ownKeys(sourceShape(schema)).filter((key) => !omitted.has(key)));
  return clone(schema, mergeDefs(currDef, { shape: newShape, checks: [] }));
}
function extend(schema, shape) {
  if (!isPlainObject(shape)) {
    throw new Error("Invalid input to extend: expected a plain object");
  }
  const checks = schema._zod.def.checks;
  const hasChecks = checks && checks.length > 0;
  if (hasChecks) {
    const existingShape = sourceShape(schema);
    for (const key of Reflect.ownKeys(shape)) {
      if (Object.getOwnPropertyDescriptor(existingShape, key) !== void 0) {
        throw new Error("Cannot overwrite keys on object schemas containing refinements. Use `.safeExtend()` instead.");
      }
    }
  }
  return clone(schema, mergeDefs(schema._zod.def, { shape: extended(schema, shape) }));
}
function extended(schema, shape) {
  const newShape = {};
  mirrorShape(newShape, schema, Reflect.ownKeys(sourceShape(schema)));
  mirrorProps(newShape, shape);
  return newShape;
}
function safeExtend(schema, shape) {
  if (!isPlainObject(shape)) {
    throw new Error("Invalid input to safeExtend: expected a plain object");
  }
  return clone(schema, mergeDefs(schema._zod.def, { shape: extended(schema, shape) }));
}
function merge(a, b) {
  if (!b?._zod?.def) {
    throw new Error("Invalid input to merge: expected an object schema. To merge a plain shape, use `.extend()`.");
  }
  if (a._zod.def.checks?.length) {
    throw new Error(".merge() cannot be used on object schemas containing refinements. Use .safeExtend() instead.");
  }
  const newShape = {};
  mirrorShape(newShape, a, Reflect.ownKeys(sourceShape(a)));
  mirrorShape(newShape, b, Reflect.ownKeys(sourceShape(b)));
  const def = mergeDefs(a._zod.def, {
    shape: newShape,
    get catchall() {
      return b._zod.def.catchall;
    },
    checks: b._zod.def.checks ?? []
  });
  return clone(a, def);
}
function partial(Class2, schema, mask, name = "partial") {
  const currDef = schema._zod.def;
  const checks = currDef.checks;
  const hasChecks = checks && checks.length > 0;
  if (hasChecks) {
    throw new Error(`.${name}() cannot be used on object schemas containing refinements`);
  }
  const selected = mask ? new Set(maskedKeys(schema, mask)) : void 0;
  const newShape = {};
  mirrorShape(newShape, schema, Reflect.ownKeys(sourceShape(schema)), Class2 && ((value, key) => selected && !selected.has(key) ? value : new Class2({ type: "optional", innerType: value })));
  return clone(schema, mergeDefs(schema._zod.def, { shape: newShape, checks: [] }));
}
function required(Class2, schema, mask) {
  const selected = mask ? new Set(maskedKeys(schema, mask)) : void 0;
  const newShape = {};
  mirrorShape(newShape, schema, Reflect.ownKeys(sourceShape(schema)), (value, key) => (
    // overwrite with non-optional
    selected && !selected.has(key) ? value : new Class2({ type: "nonoptional", innerType: value })
  ));
  return clone(schema, mergeDefs(schema._zod.def, { shape: newShape }));
}
function aborted(x, startIndex = 0) {
  if (x.aborted === true)
    return true;
  for (let i = startIndex; i < x.issues.length; i++) {
    if (x.issues[i]?.continue !== true) {
      return true;
    }
  }
  return false;
}
function explicitlyAborted(x, startIndex = 0) {
  if (x.aborted === true)
    return true;
  for (let i = startIndex; i < x.issues.length; i++) {
    if (x.issues[i]?.continue === false) {
      return true;
    }
  }
  return false;
}
function prefixIssues(path, issues) {
  return issues.map((iss) => {
    var _a3;
    (_a3 = iss).path ?? (_a3.path = []);
    iss.path.unshift(path);
    return iss;
  });
}
function unwrapMessage(message) {
  return typeof message === "string" ? message : message?.message;
}
function sizeCaps(defChecks) {
  const caps = [];
  for (const ch of defChecks ?? []) {
    const d = ch._zod.def;
    if (!/_(length|size)$|_equals$/.test(d.check))
      break;
    const max = d.maximum ?? d.length ?? d.size;
    if (max >= 0)
      caps.push([max, ch]);
  }
  return caps;
}
function attachSchema(issues, start, inst) {
  var _a3;
  for (let i = start; i < issues.length; i++) {
    (_a3 = issues[i]).schema ?? (_a3.schema = inst);
  }
}
function finalizeIssue(iss, ctx, config2) {
  var _a3;
  const traits = iss.inst?._zod?.traits;
  if (traits?.has("$ZodType")) {
    if (traits.has("$ZodCheck"))
      (_a3 = iss).schema ?? (_a3.schema = iss.inst);
    else
      iss.schema = iss.inst;
  }
  const schemaError = iss.schema !== iss.inst ? iss.schema?._zod.def?.error : void 0;
  const message = iss.message ? iss.message : unwrapMessage(iss.inst?._zod.def?.error?.(iss)) ?? unwrapMessage(schemaError?.(iss)) ?? unwrapMessage(ctx?.error?.(iss)) ?? unwrapMessage(config2.customError?.(iss)) ?? unwrapMessage(config2.localeError?.(iss)) ?? "Invalid input";
  const full = {};
  for (const k of Object.keys(iss)) {
    if (k === "inst" || k === "schema" || k === "continue" || k === "input" || k === "__proto__")
      continue;
    full[k] = iss[k];
  }
  full.path ?? (full.path = []);
  full.message = message;
  if (ctx?.reportInput) {
    full.input = iss.input;
  }
  return full;
}
function getSizableOrigin(input2) {
  if (input2 instanceof Set)
    return "set";
  if (input2 instanceof Map)
    return "map";
  if (input2 instanceof File)
    return "file";
  return "unknown";
}
var highSurrogate = /[\uD800-\uDBFF]/;
function codePointLength(str) {
  const units = str.length;
  if (!highSurrogate.test(str))
    return units;
  let count = units;
  for (let i = 0; i < units - 1; i++) {
    if ((str.charCodeAt(i) & 64512) === 55296 && (str.charCodeAt(i + 1) & 64512) === 56320) {
      count--;
      i++;
    }
  }
  return count;
}
function getLengthableOrigin(input2) {
  if (Array.isArray(input2))
    return "array";
  if (typeof input2 === "string")
    return "string";
  return "unknown";
}
function parsedType(data) {
  const t = typeof data;
  switch (t) {
    case "number": {
      return Number.isNaN(data) ? "nan" : "number";
    }
    case "object": {
      if (data === null) {
        return "null";
      }
      if (Array.isArray(data)) {
        return "array";
      }
      const obj = data;
      if (obj && Object.getPrototypeOf(obj) !== Object.prototype && "constructor" in obj && obj.constructor) {
        return obj.constructor.name;
      }
    }
  }
  return t;
}
function issue(...args) {
  const [iss, input2, inst] = args;
  if (typeof iss === "string") {
    return {
      message: iss,
      code: "custom",
      input: input2,
      inst
    };
  }
  return { ...iss };
}
function cleanEnum(obj) {
  return Object.entries(obj).filter(([k, _]) => {
    return Number.isNaN(Number.parseInt(k, 10));
  }).map((el) => el[1]);
}
function base64ToUint8Array(base643) {
  const binaryString = atob(base643);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}
function uint8ArrayToBase64(bytes) {
  let binaryString = "";
  for (let i = 0; i < bytes.length; i++) {
    binaryString += String.fromCharCode(bytes[i]);
  }
  return btoa(binaryString);
}
function base64urlToUint8Array(base64url3) {
  const base643 = base64url3.replace(/-/g, "+").replace(/_/g, "/");
  const padding = "=".repeat((4 - base643.length % 4) % 4);
  return base64ToUint8Array(base643 + padding);
}
function uint8ArrayToBase64url(bytes) {
  return uint8ArrayToBase64(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");
}
function hexToUint8Array(hex3) {
  const cleanHex = hex3.replace(/^0x/, "");
  if (cleanHex.length % 2 !== 0) {
    throw new Error("Invalid hex string length");
  }
  const bytes = new Uint8Array(cleanHex.length / 2);
  for (let i = 0; i < cleanHex.length; i += 2) {
    bytes[i / 2] = Number.parseInt(cleanHex.slice(i, i + 2), 16);
  }
  return bytes;
}
function uint8ArrayToHex(bytes) {
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
}
var Class = class {
  constructor(..._args) {
  }
};
function members(proto, table) {
  for (const key in table) {
    const desc = Object.getOwnPropertyDescriptor(table, key);
    if (desc.get)
      Object.defineProperty(proto, key, { ...desc, enumerable: false });
    else
      defineBound(proto, key, desc.value);
  }
}
function own(inst, key, value, enumerable = true) {
  Object.defineProperty(inst, key, { configurable: true, writable: true, enumerable, value });
  return value;
}
function hide(inst, key, value) {
  return own(inst, key, value, false);
}
// @__NO_SIDE_EFFECTS__
function derived(computes, table) {
  for (const key in computes) {
    const compute = computes[key];
    Object.defineProperty(table, key, {
      configurable: true,
      enumerable: true,
      get() {
        return own(this, key, compute(this));
      },
      set(value) {
        own(this, key, value);
      }
    });
  }
  return table;
}
function defineBound(proto, key, fn) {
  Object.defineProperty(proto, key, {
    configurable: true,
    get() {
      return this == null ? fn : own(this, key, fn.bind(this));
    },
    set(value) {
      own(this, key, value);
    }
  });
}
function claim(inst, sentinel) {
  const proto = Object.getPrototypeOf(inst);
  return sentinel in proto ? void 0 : proto;
}
var installing;
var broke = false;
var breaker = {
  configurable: true,
  get() {
    broke = true;
    return void 0;
  }
};
function defineLazyInternal(inst, key, compute) {
  const proto = Object.getPrototypeOf(inst._zod);
  if (key in proto && installing !== inst._zod) {
    installing = void 0;
    return;
  }
  installing = inst._zod;
  Object.defineProperty(proto, key, {
    configurable: true,
    get() {
      Object.defineProperty(this, key, breaker);
      const outer = broke;
      broke = false;
      try {
        const value = compute(this);
        if (broke)
          delete this[key];
        else
          Object.defineProperty(this, key, { configurable: true, writable: true, value });
        broke = broke || outer;
        return value;
      } catch (err) {
        delete this[key];
        broke = broke || outer;
        throw err;
      }
    },
    set(value) {
      Object.defineProperty(this, key, { configurable: true, writable: true, value });
    }
  });
}
function installLazyProp(inst, key, make, enumerable) {
  const proto = claim(inst, key);
  if (!proto)
    return;
  Object.defineProperty(proto, key, {
    configurable: true,
    get() {
      const desc = { configurable: true, writable: true, enumerable, value: void 0 };
      Object.defineProperty(this, key, desc);
      desc.value = make(this);
      Object.defineProperty(this, key, desc);
      return desc.value;
    },
    set(value) {
      Object.defineProperty(this, key, { configurable: true, writable: true, enumerable, value });
    }
  });
}
var CONSTANT_CATCH = "~constantCatch";
function constantCatch(value) {
  const fn = () => value;
  fn[CONSTANT_CATCH] = true;
  return fn;
}

// tools/compiler/node_modules/zod/v4/core/core.js
var _a;
var NEVER = /* @__PURE__ */ Object.freeze({
  status: "aborted"
});
var _zodDesc = { value: void 0, enumerable: false };
var _E = "captureStackTrace" in Error ? Error : null;
function newError(Definition) {
  const E = _E;
  if (E) {
    const saved = E.stackTraceLimit;
    if (typeof saved === "number") {
      try {
        E.stackTraceLimit = 0;
      } catch {
        _E = null;
        return new Definition();
      }
      try {
        return new Definition();
      } finally {
        E.stackTraceLimit = saved;
      }
    }
  }
  return new Definition();
}
// @__NO_SIDE_EFFECTS__
function $constructor(name, initializer3, proto, params) {
  const zodProto = {};
  function Internals(def) {
    this.def = def;
    this.constr = _;
    this.traits = /* @__PURE__ */ new Set();
  }
  Internals.prototype = zodProto;
  const protoMembers = proto;
  const initialized = protoMembers && /* @__PURE__ */ new WeakSet();
  function init(inst, def) {
    if (!inst._zod) {
      _zodDesc.value = new Internals(def);
      try {
        Object.defineProperty(inst, "_zod", _zodDesc);
      } finally {
        _zodDesc.value = void 0;
      }
    } else if (inst._zod.traits.has(name)) {
      return;
    }
    inst._zod.traits.add(name);
    initializer3(inst, def);
    if (initialized) {
      const own2 = Object.getPrototypeOf(inst);
      const ctorProto = inst._zod.constr.prototype;
      let up = own2;
      while (up && up !== ctorProto)
        up = Object.getPrototypeOf(up);
      const target = up ?? own2;
      if (!initialized.has(target)) {
        initialized.add(target);
        members(target, protoMembers);
      }
    }
    const proto2 = _.prototype;
    for (const k in proto2) {
      if (!Object.prototype.hasOwnProperty.call(proto2, k))
        continue;
      if (!(k in inst)) {
        inst[k] = proto2[k].bind(inst);
      }
    }
  }
  const Parent = params?.Parent ?? Object;
  class Definition extends Parent {
  }
  Object.defineProperty(Definition, "name", { value: name });
  function _(def) {
    const inst = params?.Parent ? newError(Definition) : this;
    init(inst, def);
    const deferred = inst._zod.deferred;
    if (deferred) {
      for (const fn of deferred) {
        fn();
      }
      inst._zod.deferred = void 0;
    }
    const pp = globalThis.__zod_globalConfig?.postProcessor;
    if (pp)
      pp(inst);
    return inst;
  }
  Object.defineProperty(_, "init", { value: init });
  Object.defineProperty(_, Symbol.hasInstance, {
    value: (inst) => {
      if (params?.Parent && inst instanceof params.Parent)
        return true;
      return inst?._zod?.traits?.has(name);
    }
  });
  Object.defineProperty(_, "name", { value: name });
  return _;
}
var $brand = /* @__PURE__ */ Symbol("zod_brand");
var $ZodAsyncError = class extends Error {
  constructor() {
    super(`Encountered Promise during synchronous parse. Use .parseAsync() instead.`);
  }
};
var $ZodEncodeError = class extends Error {
  constructor(name) {
    super(`Encountered unidirectional transform during encode: ${name}`);
    this.name = "ZodEncodeError";
  }
};
(_a = globalThis).__zod_globalConfig ?? (_a.__zod_globalConfig = {});
var globalConfig = globalThis.__zod_globalConfig;
function config(newConfig) {
  if (newConfig)
    Object.assign(globalConfig, newConfig);
  return globalConfig;
}

// tools/compiler/node_modules/zod/v4/core/errors.js
function _getMessage() {
  const internals = this._zod;
  internals.message ?? (internals.message = JSON.stringify(internals.def, jsonStringifyReplacer, 2));
  return internals.message;
}
function _setMessage(value) {
  this._zod.message = value;
}
var _messageDesc = {
  get: _getMessage,
  set: _setMessage,
  enumerable: true,
  configurable: true
};
var _issuesDesc = { value: void 0, enumerable: false };
var _installedToString = /* @__PURE__ */ new WeakSet([Object.prototype, Error.prototype]);
var initializer = (inst, def) => {
  inst.name = "$ZodError";
  _issuesDesc.value = def;
  Object.defineProperty(inst, "issues", _issuesDesc);
  _issuesDesc.value = void 0;
  Object.defineProperty(inst, "message", _messageDesc);
  const proto = Object.getPrototypeOf(inst);
  if (!_installedToString.has(proto)) {
    _installedToString.add(proto);
    Object.defineProperty(proto, "toString", {
      configurable: true,
      enumerable: false,
      get() {
        const value = () => this.message;
        Object.defineProperty(this, "toString", { value, configurable: true, writable: true });
        return value;
      },
      set(value) {
        Object.defineProperty(this, "toString", { value, configurable: true, writable: true });
      }
    });
  }
};
var $ZodError = $constructor("$ZodError", initializer);
var $ZodRealError = $constructor("$ZodError", initializer, void 0, {
  Parent: Error
});
function node(obj, key, make) {
  if (!Object.prototype.hasOwnProperty.call(obj, key)) {
    if (key === "__proto__") {
      Object.defineProperty(obj, key, { value: make(), writable: true, enumerable: true, configurable: true });
    } else {
      obj[key] = make();
    }
  }
  return obj[key];
}
function flattenError(error2, mapper = (issue2) => issue2.message) {
  const fieldErrors = {};
  const formErrors = [];
  for (const sub of error2.issues) {
    if (sub.path.length > 0) {
      node(fieldErrors, sub.path[0], () => []).push(mapper(sub));
    } else {
      formErrors.push(mapper(sub));
    }
  }
  return { formErrors, fieldErrors };
}
function formatError(error2, mapper = (issue2) => issue2.message) {
  const fieldErrors = { _errors: [] };
  const processError = (error3, path = []) => {
    for (const issue2 of error3.issues) {
      if (issue2.code === "invalid_union" && issue2.errors.length) {
        issue2.errors.map((issues) => processError({ issues }, [...path, ...issue2.path]));
      } else if (issue2.code === "invalid_key") {
        processError({ issues: issue2.issues }, [...path, ...issue2.path]);
      } else if (issue2.code === "invalid_element") {
        processError({ issues: issue2.issues }, [...path, ...issue2.path]);
      } else {
        const fullpath = [...path, ...issue2.path];
        if (fullpath.length === 0) {
          fieldErrors._errors.push(mapper(issue2));
        } else {
          let curr = fieldErrors;
          let i = 0;
          while (i < fullpath.length) {
            const el = fullpath[i];
            const terminal = i === fullpath.length - 1;
            if (el === "_errors") {
              if (terminal)
                curr._errors.push(mapper(issue2));
              i++;
              continue;
            }
            if (!Object.prototype.hasOwnProperty.call(curr, el)) {
              Object.defineProperty(curr, el, {
                value: { _errors: [] },
                enumerable: true,
                writable: true,
                configurable: true
              });
            }
            const node2 = curr[el];
            if (terminal) {
              node2._errors.push(mapper(issue2));
            }
            curr = node2;
            i++;
          }
        }
      }
    }
  };
  processError(error2);
  return fieldErrors;
}
function treeifyError(error2, mapper = (issue2) => issue2.message) {
  const result = { errors: [] };
  const processError = (error3, path = []) => {
    var _a3;
    for (const issue2 of error3.issues) {
      if (issue2.code === "invalid_union" && issue2.errors.length) {
        issue2.errors.map((issues) => processError({ issues }, [...path, ...issue2.path]));
      } else if (issue2.code === "invalid_key") {
        processError({ issues: issue2.issues }, [...path, ...issue2.path]);
      } else if (issue2.code === "invalid_element") {
        processError({ issues: issue2.issues }, [...path, ...issue2.path]);
      } else {
        const fullpath = [...path, ...issue2.path];
        if (fullpath.length === 0) {
          result.errors.push(mapper(issue2));
          continue;
        }
        let curr = result;
        let i = 0;
        while (i < fullpath.length) {
          const el = fullpath[i];
          const terminal = i === fullpath.length - 1;
          if (typeof el === "string") {
            curr.properties ?? (curr.properties = {});
            if (!Object.prototype.hasOwnProperty.call(curr.properties, el)) {
              Object.defineProperty(curr.properties, el, {
                value: { errors: [] },
                enumerable: true,
                writable: true,
                configurable: true
              });
            }
            curr = curr.properties[el];
          } else {
            curr.items ?? (curr.items = []);
            (_a3 = curr.items)[el] ?? (_a3[el] = { errors: [] });
            curr = curr.items[el];
          }
          if (terminal) {
            curr.errors.push(mapper(issue2));
          }
          i++;
        }
      }
    }
  };
  processError(error2);
  return result;
}
function toDotPath(_path) {
  const segs = [];
  const path = _path.map((seg) => typeof seg === "object" ? seg.key : seg);
  for (const seg of path) {
    if (typeof seg === "number")
      segs.push(`[${seg}]`);
    else if (typeof seg === "symbol")
      segs.push(`[${JSON.stringify(String(seg))}]`);
    else if (/[^\w$]/.test(seg))
      segs.push(`[${JSON.stringify(seg)}]`);
    else {
      if (segs.length)
        segs.push(".");
      segs.push(seg);
    }
  }
  return segs.join("");
}
function prettifyError(error2) {
  const lines = [];
  const issues = [...error2.issues].sort((a, b) => (a.path ?? []).length - (b.path ?? []).length);
  for (const issue2 of issues) {
    lines.push(`\u2716 ${issue2.message}`);
    if (issue2.path?.length)
      lines.push(`  \u2192 at ${toDotPath(issue2.path)}`);
  }
  return lines.join("\n");
}

// tools/compiler/node_modules/zod/v4/core/parse.js
function finalizeParams(callee, params) {
  return { callee: params?.callee ?? callee, Err: params?.Err };
}
var _parse = (_Err) => {
  const fn = (schema, value, _ctx, _params) => {
    const ctx = _ctx ? { ..._ctx, async: false } : { async: false };
    const result = schema._zod.run({ value, issues: [] }, ctx);
    if (result instanceof Promise) {
      throw new $ZodAsyncError();
    }
    if (result.issues.length) {
      const e = new (_params?.Err ?? _Err)(result.issues.map((iss) => finalizeIssue(iss, ctx, config())));
      captureStackTrace(e, _params?.callee ?? fn);
      throw e;
    }
    return result.value;
  };
  return fn;
};
var parse = /* @__PURE__ */ _parse($ZodRealError);
var _parseAsync = (_Err) => {
  const fn = async (schema, value, _ctx, params) => {
    const ctx = _ctx ? { ..._ctx, async: true } : { async: true };
    let result = schema._zod.run({ value, issues: [] }, ctx);
    if (result instanceof Promise)
      result = await result;
    if (result.issues.length) {
      const e = new (params?.Err ?? _Err)(result.issues.map((iss) => finalizeIssue(iss, ctx, config())));
      captureStackTrace(e, params?.callee ?? fn);
      throw e;
    }
    return result.value;
  };
  return fn;
};
var parseAsync = /* @__PURE__ */ _parseAsync($ZodRealError);
var _safeParse = (_Err) => (schema, value, _ctx) => {
  const ctx = _ctx ? { ..._ctx, async: false } : { async: false };
  const result = schema._zod.run({ value, issues: [] }, ctx);
  if (result instanceof Promise) {
    throw new $ZodAsyncError();
  }
  return result.issues.length ? failure(_Err, result.issues, ctx) : { success: true, data: result.value };
};
var safeParse = /* @__PURE__ */ _safeParse($ZodRealError);
function failure(Err, issues, ctx) {
  let error2;
  return {
    success: false,
    get error() {
      if (!error2) {
        error2 = new Err(issues.map((iss) => finalizeIssue(iss, ctx, config())));
        issues = void 0;
        ctx = void 0;
      }
      return error2;
    },
    set error(e) {
      error2 = e;
      issues = void 0;
      ctx = void 0;
    }
  };
}
var _safeParseAsync = (_Err) => async (schema, value, _ctx) => {
  const ctx = _ctx ? { ..._ctx, async: true } : { async: true };
  let result = schema._zod.run({ value, issues: [] }, ctx);
  if (result instanceof Promise)
    result = await result;
  return result.issues.length ? failure(_Err, result.issues, ctx) : { success: true, data: result.value };
};
var safeParseAsync = /* @__PURE__ */ _safeParseAsync($ZodRealError);
var COMPILE_INVALID = /* @__PURE__ */ Symbol.for("zod.compile.invalid");
var COMPILE_FALLBACK = /* @__PURE__ */ Symbol.for("zod.compile.fallback");
var validate = ((schema, value, _ctx) => {
  const validator = schema._zod.bag.validator;
  if (validator !== void 0) {
    if (validator(value) !== COMPILE_INVALID)
      return true;
    if (validator.definite === true && _ctx === void 0)
      return false;
  }
  return validateFallback(schema, value, _ctx);
});
function validateFallback(schema, value, _ctx) {
  const ctx = _ctx ? { ..._ctx, async: false, abortEarly: true } : { async: false, abortEarly: true };
  const fallbackRun = schema._zod.bag.fallbackRun;
  let result;
  if (fallbackRun) {
    ctx[COMPILE_FALLBACK] = true;
    result = fallbackRun({ value, issues: [] }, ctx);
  } else {
    result = schema._zod.run({ value, issues: [] }, ctx);
  }
  if (result instanceof Promise) {
    throw new $ZodAsyncError();
  }
  return result.issues.length === 0;
}
var validateAsync = async (schema, value, _ctx) => {
  const ctx = _ctx ? { ..._ctx, async: true, abortEarly: true } : { async: true, abortEarly: true };
  let result = schema._zod.run({ value, issues: [] }, ctx);
  if (result instanceof Promise)
    result = await result;
  return result.issues.length === 0;
};
var _encode = (_Err) => {
  const parse3 = _parse(_Err);
  const fn = (schema, value, _ctx, _params) => {
    const ctx = _ctx ? { ..._ctx, direction: "backward" } : { direction: "backward" };
    return parse3(schema, value, ctx, finalizeParams(fn, _params));
  };
  return fn;
};
var encode = /* @__PURE__ */ _encode($ZodRealError);
var _decode = (_Err) => {
  const parse3 = _parse(_Err);
  const fn = (schema, value, _ctx, _params) => {
    return parse3(schema, value, _ctx, finalizeParams(fn, _params));
  };
  return fn;
};
var decode = /* @__PURE__ */ _decode($ZodRealError);
var _encodeAsync = (_Err) => {
  const parseAsync3 = _parseAsync(_Err);
  const fn = async (schema, value, _ctx, _params) => {
    const ctx = _ctx ? { ..._ctx, direction: "backward" } : { direction: "backward" };
    return await parseAsync3(schema, value, ctx, finalizeParams(fn, _params));
  };
  return fn;
};
var encodeAsync = /* @__PURE__ */ _encodeAsync($ZodRealError);
var _decodeAsync = (_Err) => {
  const parseAsync3 = _parseAsync(_Err);
  const fn = async (schema, value, _ctx, _params) => {
    return await parseAsync3(schema, value, _ctx, finalizeParams(fn, _params));
  };
  return fn;
};
var decodeAsync = /* @__PURE__ */ _decodeAsync($ZodRealError);
var _safeEncode = (_Err) => (schema, value, _ctx) => {
  const ctx = _ctx ? { ..._ctx, direction: "backward" } : { direction: "backward" };
  return _safeParse(_Err)(schema, value, ctx);
};
var safeEncode = /* @__PURE__ */ _safeEncode($ZodRealError);
var _safeDecode = (_Err) => (schema, value, _ctx) => {
  return _safeParse(_Err)(schema, value, _ctx);
};
var safeDecode = /* @__PURE__ */ _safeDecode($ZodRealError);
var _safeEncodeAsync = (_Err) => async (schema, value, _ctx) => {
  const ctx = _ctx ? { ..._ctx, direction: "backward" } : { direction: "backward" };
  return _safeParseAsync(_Err)(schema, value, ctx);
};
var safeEncodeAsync = /* @__PURE__ */ _safeEncodeAsync($ZodRealError);
var _safeDecodeAsync = (_Err) => async (schema, value, _ctx) => {
  return _safeParseAsync(_Err)(schema, value, _ctx);
};
var safeDecodeAsync = /* @__PURE__ */ _safeDecodeAsync($ZodRealError);

// tools/compiler/node_modules/zod/v4/core/regexes.js
var regexes_exports = {};
__export(regexes_exports, {
  anyString: () => anyString,
  base64: () => base64,
  base64url: () => base64url,
  bigint: () => bigint,
  boolean: () => boolean,
  browserEmail: () => browserEmail,
  cidrv4: () => cidrv4,
  cidrv6: () => cidrv6,
  creditCard: () => creditCard,
  cuid: () => cuid,
  cuid2: () => cuid2,
  currencyCode: () => currencyCode,
  date: () => date,
  datetime: () => datetime,
  domain: () => domain,
  duration: () => duration,
  e164: () => e164,
  email: () => email,
  emoji: () => emoji,
  extendedDuration: () => extendedDuration,
  guid: () => guid,
  hex: () => hex,
  hostname: () => hostname,
  html5Email: () => html5Email,
  httpProtocol: () => httpProtocol,
  iban: () => iban,
  idnEmail: () => idnEmail,
  integer: () => integer,
  ipv4: () => ipv4,
  ipv6: () => ipv6,
  ksuid: () => ksuid,
  lowercase: () => lowercase,
  mac: () => mac,
  md5_base64: () => md5_base64,
  md5_base64url: () => md5_base64url,
  md5_hex: () => md5_hex,
  nanoid: () => nanoid,
  nanoidOfLength: () => nanoidOfLength,
  null: () => _null,
  number: () => number,
  rfc5322Email: () => rfc5322Email,
  sha1_base64: () => sha1_base64,
  sha1_base64url: () => sha1_base64url,
  sha1_hex: () => sha1_hex,
  sha256_base64: () => sha256_base64,
  sha256_base64url: () => sha256_base64url,
  sha256_hex: () => sha256_hex,
  sha384_base64: () => sha384_base64,
  sha384_base64url: () => sha384_base64url,
  sha384_hex: () => sha384_hex,
  sha512_base64: () => sha512_base64,
  sha512_base64url: () => sha512_base64url,
  sha512_hex: () => sha512_hex,
  string: () => string,
  time: () => time,
  ulid: () => ulid,
  undefined: () => _undefined,
  unicodeEmail: () => unicodeEmail,
  uppercase: () => uppercase,
  uuid: () => uuid,
  uuid4: () => uuid4,
  uuid6: () => uuid6,
  uuid7: () => uuid7,
  xid: () => xid
});
var cuid = /^[cC][0-9a-z]{6,}$/;
var cuid2 = /^[0-9a-z]+$/;
var ulid = /^[0-7][0-9A-HJKMNP-TV-Za-hjkmnp-tv-z]{25}$/;
var xid = /^[0-9a-vA-V]{20}$/;
var ksuid = /^[A-Za-z0-9]{27}$/;
var nanoid = /^[a-zA-Z0-9_-]{21}$/;
function nanoidOfLength(length) {
  return new RegExp(`^[a-zA-Z0-9_-]{${length}}$`);
}
var duration = /^P(?:(\d+W)|(?!.*W)(?=\d|T\d)(\d+Y)?(\d+M)?(\d+D)?(T(?=\d)(\d+H)?(\d+M)?(\d+([.,]\d+)?S)?)?)$/;
var extendedDuration = /^[-+]?P(?!$)(?:(?:[-+]?\d+Y)|(?:[-+]?\d+[.,]\d+Y$))?(?:(?:[-+]?\d+M)|(?:[-+]?\d+[.,]\d+M$))?(?:(?:[-+]?\d+W)|(?:[-+]?\d+[.,]\d+W$))?(?:(?:[-+]?\d+D)|(?:[-+]?\d+[.,]\d+D$))?(?:T(?=[\d+-])(?:(?:[-+]?\d+H)|(?:[-+]?\d+[.,]\d+H$))?(?:(?:[-+]?\d+M)|(?:[-+]?\d+[.,]\d+M$))?(?:[-+]?\d+(?:[.,]\d+)?S)?)??$/;
var guid = /^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})$/;
var uuid = (version2) => {
  if (!version2)
    return /^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$/;
  return new RegExp(`^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-${version2}[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12})$`);
};
var uuid4 = /* @__PURE__ */ uuid(4);
var uuid6 = /* @__PURE__ */ uuid(6);
var uuid7 = /* @__PURE__ */ uuid(7);
var email = /^(?:[A-Za-z0-9_'+\-]+\.)*[A-Za-z0-9_'+\-]*[A-Za-z0-9_+-]@(?:[A-Za-z0-9][A-Za-z0-9\-]*\.)+[A-Za-z]{2,}$/;
var html5Email = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
var rfc5322Email = /^(([^<>()\[\]\\.,;:\s@"]+(\.[^<>()\[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/;
var unicodeEmail = /^[^\s@"]{1,64}@[^\s@]{1,255}$/u;
var idnEmail = unicodeEmail;
var browserEmail = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
var _emoji = `^(?=[\\s\\S]*[\\p{Extended_Pictographic}\\p{Regional_Indicator}\\u20E3])[\\p{Extended_Pictographic}\\p{Emoji_Component}]+$`;
function emoji() {
  return new RegExp(_emoji, "u");
}
var ipv4 = /^(?:(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])$/;
var ipv6 = /^(([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:))$/;
var mac = (delimiter) => {
  const escapedDelim = escapeRegex(delimiter ?? ":");
  return new RegExp(`^(?:[0-9A-F]{2}${escapedDelim}){5}[0-9A-F]{2}$|^(?:[0-9a-f]{2}${escapedDelim}){5}[0-9a-f]{2}$`);
};
var cidrv4 = /^((25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\/([0-9]|[1-2][0-9]|3[0-2])$/;
var cidrv6 = /^(([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:))\/(12[0-8]|1[01][0-9]|[1-9]?[0-9])$/;
var base64 = /^$|^(?:[0-9a-zA-Z+/]{4})*(?:(?:[0-9a-zA-Z+/]{2}==)|(?:[0-9a-zA-Z+/]{3}=))?$/;
var base64url = /^(?:[A-Za-z0-9_-]{4})*(?:[A-Za-z0-9_-]{2,3})?$/;
var hostname = /^(?=.{1,253}\.?$)[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[-0-9a-zA-Z]{0,61}[0-9a-zA-Z])?)*\.?$/;
var domain = /^(?=.{1,253}$)([a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,63}$/;
var httpProtocol = /^https?$/;
var e164 = /^\+[1-9]\d{6,14}$/;
var creditCard = /^\d(?:[ -]?\d){11,18}$/;
var currencyCode = /^(?:AED|AFN|ALL|AMD|AOA|ARS|AUD|AWG|AZN|BAM|BBD|BDT|BHD|BIF|BMD|BND|BOB|BOV|BRL|BSD|BTN|BWP|BYN|BZD|CAD|CDF|CHE|CHF|CHW|CLF|CLP|CNY|COP|COU|CRC|CUP|CVE|CZK|DJF|DKK|DOP|DZD|EGP|ERN|ETB|EUR|FJD|FKP|GBP|GEL|GHS|GIP|GMD|GNF|GTQ|GYD|HKD|HNL|HTG|HUF|IDR|ILS|INR|IQD|IRR|ISK|JMD|JOD|JPY|KES|KGS|KHR|KMF|KPW|KRW|KWD|KYD|KZT|LAK|LBP|LKR|LRD|LSL|LYD|MAD|MDL|MGA|MKD|MMK|MNT|MOP|MRU|MUR|MVR|MWK|MXN|MXV|MYR|MZN|NAD|NGN|NIO|NOK|NPR|NZD|OMR|PAB|PEN|PGK|PHP|PKR|PLN|PYG|QAR|RON|RSD|RUB|RWF|SAR|SBD|SCR|SDG|SEK|SGD|SHP|SLE|SOS|SRD|SSP|STN|SVC|SYP|SZL|THB|TJS|TMT|TND|TOP|TRY|TTD|TWD|TZS|UAH|UGX|USD|USN|UYI|UYU|UYW|UZS|VED|VES|VND|VUV|WST|XAD|XAF|XAG|XAU|XBA|XBB|XBC|XBD|XCD|XCG|XDR|XOF|XPD|XPF|XPT|XSU|XTS|XUA|XXX|YER|ZAR|ZMW|ZWG)$/;
var iban = /^[A-Z]{2}(?!00|01|99)\d{2}[A-Z0-9]{11,30}$/;
var dateSource = `(?:(?:\\d\\d[2468][048]|\\d\\d[13579][26]|\\d\\d0[48]|[02468][048]00|[13579][26]00)-02-29|\\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\\d|30)|(?:02)-(?:0[1-9]|1\\d|2[0-8])))`;
function anchor(source) {
  return new RegExp(`^${source}$`);
}
var date = /* @__PURE__ */ anchor(dateSource);
function timeSource(args) {
  const hhmm = `(?:[01]\\d|2[0-3]):[0-5]\\d`;
  const regex = typeof args.precision === "number" ? args.precision === -1 ? `${hhmm}` : args.precision === 0 ? `${hhmm}:[0-5]\\d` : `${hhmm}:[0-5]\\d\\.\\d{${args.precision}}` : args.seconds ? `${hhmm}:[0-5]\\d(?:\\.\\d+)?` : `${hhmm}(?::[0-5]\\d(?:\\.\\d+)?)?`;
  return regex;
}
function time(args) {
  return new RegExp(`^${timeSource(args)}$`);
}
function datetime(args) {
  const opts = ["Z"];
  if (args.offset)
    opts.push(`([+-](?:[01]\\d|2[0-3]):[0-5]\\d)`);
  const qualified = `${timeSource({ precision: args.precision, seconds: true })}(?:${opts.join("|")})`;
  const timeRegex = args.local ? `${qualified}|${timeSource({ precision: args.precision })}` : qualified;
  return new RegExp(`^${dateSource}T(?:${timeRegex})$`);
}
var anyString = /^[\s\S]{0,}$/;
var string = (params) => {
  const regex = params ? `[\\s\\S]{${params?.minimum ?? 0},${params?.maximum ?? ""}}` : `[\\s\\S]*`;
  return new RegExp(`^${regex}$`);
};
var bigint = /^-?\d+n?$/;
var integer = /^-?\d+$/;
var number = /^-?\d+(?:\.\d+)?$/;
var boolean = /^(?:true|false)$/i;
var _null = /^null$/i;
var _undefined = /^undefined$/i;
var lowercase = /^[^A-Z]*$/;
var uppercase = /^[^a-z]*$/;
var hex = /^[0-9a-fA-F]*$/;
function fixedBase64(bodyLength, padding) {
  return new RegExp(`^[A-Za-z0-9+/]{${bodyLength}}${padding}$`);
}
function fixedBase64url(length) {
  return new RegExp(`^[A-Za-z0-9_-]{${length}}$`);
}
var md5_hex = /^[0-9a-fA-F]{32}$/;
var md5_base64 = /* @__PURE__ */ fixedBase64(22, "==");
var md5_base64url = /* @__PURE__ */ fixedBase64url(22);
var sha1_hex = /^[0-9a-fA-F]{40}$/;
var sha1_base64 = /* @__PURE__ */ fixedBase64(27, "=");
var sha1_base64url = /* @__PURE__ */ fixedBase64url(27);
var sha256_hex = /^[0-9a-fA-F]{64}$/;
var sha256_base64 = /* @__PURE__ */ fixedBase64(43, "=");
var sha256_base64url = /* @__PURE__ */ fixedBase64url(43);
var sha384_hex = /^[0-9a-fA-F]{96}$/;
var sha384_base64 = /* @__PURE__ */ fixedBase64(64, "");
var sha384_base64url = /* @__PURE__ */ fixedBase64url(64);
var sha512_hex = /^[0-9a-fA-F]{128}$/;
var sha512_base64 = /* @__PURE__ */ fixedBase64(86, "==");
var sha512_base64url = /* @__PURE__ */ fixedBase64url(86);

// tools/compiler/node_modules/zod/v4/core/checks.js
var $ZodCheck = /* @__PURE__ */ $constructor("$ZodCheck", (inst, def) => {
  var _a3;
  inst._zod ?? (inst._zod = {});
  inst._zod.def = def;
  (_a3 = inst._zod).onattach ?? (_a3.onattach = []);
});
var _whenHasSize = (payload) => {
  const val = payload.value;
  return !nullish(val) && val.size !== void 0;
};
var _whenHasLength = (payload) => {
  const val = payload.value;
  return !nullish(val) && val.length !== void 0;
};
var numericOriginMap = {
  number: "number",
  bigint: "bigint",
  object: "date"
};
var $ZodCheckLessThan = /* @__PURE__ */ $constructor("$ZodCheckLessThan", (inst, def) => {
  $ZodCheck.init(inst, def);
  const origin = numericOriginMap[typeof def.value];
  inst._zod.check = (payload) => {
    if (def.inclusive ? payload.value <= def.value : payload.value < def.value) {
      return;
    }
    payload.issues.push({
      origin: numericOriginMap[typeof payload.value] ?? origin,
      code: "too_big",
      maximum: typeof def.value === "object" ? def.value.getTime() : def.value,
      input: payload.value,
      inclusive: def.inclusive,
      inst,
      continue: !def.abort
    });
  };
});
var $ZodCheckGreaterThan = /* @__PURE__ */ $constructor("$ZodCheckGreaterThan", (inst, def) => {
  $ZodCheck.init(inst, def);
  const origin = numericOriginMap[typeof def.value];
  inst._zod.check = (payload) => {
    if (def.inclusive ? payload.value >= def.value : payload.value > def.value) {
      return;
    }
    payload.issues.push({
      origin: numericOriginMap[typeof payload.value] ?? origin,
      code: "too_small",
      minimum: typeof def.value === "object" ? def.value.getTime() : def.value,
      input: payload.value,
      inclusive: def.inclusive,
      inst,
      continue: !def.abort
    });
  };
});
var $ZodCheckMultipleOf = /* @__PURE__ */ $constructor("$ZodCheckMultipleOf", (inst, def) => {
  $ZodCheck.init(inst, def);
  inst._zod.check = (payload) => {
    if (typeof payload.value !== typeof def.value)
      throw new Error("Cannot mix number and bigint in multiple_of check.");
    const isMultiple = typeof payload.value === "bigint" ? (
      // `value % 0n` throws, and nothing is a multiple of zero — the number branch already fails this way via NaN
      def.value !== BigInt(0) && payload.value % def.value === BigInt(0)
    ) : floatSafeRemainder(payload.value, def.value) === 0;
    if (isMultiple)
      return;
    payload.issues.push({
      origin: typeof payload.value,
      code: "not_multiple_of",
      divisor: def.value,
      input: payload.value,
      inst,
      continue: !def.abort
    });
  };
});
var $ZodCheckNumberFormat = /* @__PURE__ */ $constructor("$ZodCheckNumberFormat", (inst, def) => {
  $ZodCheck.init(inst, def);
  def.format = def.format || "float64";
  const isInt = def.format?.includes("int");
  const origin = isInt ? "int" : "number";
  const [minimum, maximum] = NUMBER_FORMAT_RANGES[def.format];
  inst._zod.check = (payload) => {
    const input2 = payload.value;
    if (isInt) {
      if (!Number.isInteger(input2)) {
        payload.issues.push({
          expected: origin,
          format: def.format,
          code: "invalid_type",
          continue: false,
          input: input2,
          inst
        });
        return;
      }
      if (!Number.isSafeInteger(input2)) {
        if (input2 > 0) {
          payload.issues.push({
            input: input2,
            code: "too_big",
            maximum: Number.MAX_SAFE_INTEGER,
            note: "Integers must be within the safe integer range.",
            inst,
            origin,
            inclusive: true,
            continue: !def.abort
          });
        } else {
          payload.issues.push({
            input: input2,
            code: "too_small",
            minimum: Number.MIN_SAFE_INTEGER,
            note: "Integers must be within the safe integer range.",
            inst,
            origin,
            inclusive: true,
            continue: !def.abort
          });
        }
        return;
      }
    }
    if (input2 < minimum) {
      payload.issues.push({
        origin: "number",
        input: input2,
        code: "too_small",
        minimum,
        inclusive: true,
        inst,
        continue: !def.abort
      });
    }
    if (input2 > maximum) {
      payload.issues.push({
        origin: "number",
        input: input2,
        code: "too_big",
        maximum,
        inclusive: true,
        inst,
        continue: !def.abort
      });
    }
  };
});
var $ZodCheckBigIntFormat = /* @__PURE__ */ $constructor("$ZodCheckBigIntFormat", (inst, def) => {
  $ZodCheck.init(inst, def);
  const [minimum, maximum] = BIGINT_FORMAT_RANGES[def.format];
  inst._zod.check = (payload) => {
    const input2 = payload.value;
    if (input2 < minimum) {
      payload.issues.push({
        origin: "bigint",
        input: input2,
        code: "too_small",
        minimum,
        inclusive: true,
        inst,
        continue: !def.abort
      });
    }
    if (input2 > maximum) {
      payload.issues.push({
        origin: "bigint",
        input: input2,
        code: "too_big",
        maximum,
        inclusive: true,
        inst,
        continue: !def.abort
      });
    }
  };
});
var $ZodCheckMaxSize = /* @__PURE__ */ $constructor("$ZodCheckMaxSize", (inst, def) => {
  var _a3;
  $ZodCheck.init(inst, def);
  (_a3 = inst._zod.def).when ?? (_a3.when = _whenHasSize);
  inst._zod.check = (payload) => {
    const input2 = payload.value;
    const size = input2.size;
    if (size <= def.maximum)
      return;
    payload.issues.push({
      origin: getSizableOrigin(input2),
      code: "too_big",
      maximum: def.maximum,
      inclusive: true,
      input: input2,
      inst,
      continue: !def.abort
    });
  };
});
var $ZodCheckMinSize = /* @__PURE__ */ $constructor("$ZodCheckMinSize", (inst, def) => {
  var _a3;
  $ZodCheck.init(inst, def);
  (_a3 = inst._zod.def).when ?? (_a3.when = _whenHasSize);
  inst._zod.check = (payload) => {
    const input2 = payload.value;
    const size = input2.size;
    if (size >= def.minimum)
      return;
    payload.issues.push({
      origin: getSizableOrigin(input2),
      code: "too_small",
      minimum: def.minimum,
      inclusive: true,
      input: input2,
      inst,
      continue: !def.abort
    });
  };
});
var $ZodCheckSizeEquals = /* @__PURE__ */ $constructor("$ZodCheckSizeEquals", (inst, def) => {
  var _a3;
  $ZodCheck.init(inst, def);
  (_a3 = inst._zod.def).when ?? (_a3.when = _whenHasSize);
  inst._zod.check = (payload) => {
    const input2 = payload.value;
    const size = input2.size;
    if (size === def.size)
      return;
    const tooBig = size > def.size;
    payload.issues.push({
      origin: getSizableOrigin(input2),
      ...tooBig ? { code: "too_big", maximum: def.size } : { code: "too_small", minimum: def.size },
      inclusive: true,
      exact: true,
      input: payload.value,
      inst,
      continue: !def.abort
    });
  };
});
var $ZodCheckMaxLength = /* @__PURE__ */ $constructor("$ZodCheckMaxLength", (inst, def) => {
  var _a3;
  $ZodCheck.init(inst, def);
  (_a3 = inst._zod.def).when ?? (_a3.when = _whenHasLength);
  inst._zod.check = (payload) => {
    const input2 = payload.value;
    const units = input2.length;
    const length = typeof input2 === "string" && units > def.maximum ? codePointLength(input2) : units;
    if (length <= def.maximum)
      return;
    const origin = getLengthableOrigin(input2);
    payload.issues.push({
      origin,
      code: "too_big",
      maximum: def.maximum,
      inclusive: true,
      input: input2,
      inst,
      continue: !def.abort
    });
  };
});
var $ZodCheckMinLength = /* @__PURE__ */ $constructor("$ZodCheckMinLength", (inst, def) => {
  var _a3;
  $ZodCheck.init(inst, def);
  (_a3 = inst._zod.def).when ?? (_a3.when = _whenHasLength);
  inst._zod.check = (payload) => {
    const input2 = payload.value;
    const units = input2.length;
    const length = typeof input2 === "string" && units >= def.minimum && units < def.minimum * 2 ? codePointLength(input2) : units;
    if (length >= def.minimum)
      return;
    const origin = getLengthableOrigin(input2);
    payload.issues.push({
      origin,
      code: "too_small",
      minimum: def.minimum,
      inclusive: true,
      input: input2,
      inst,
      continue: !def.abort
    });
  };
});
var $ZodCheckLengthEquals = /* @__PURE__ */ $constructor("$ZodCheckLengthEquals", (inst, def) => {
  var _a3;
  $ZodCheck.init(inst, def);
  (_a3 = inst._zod.def).when ?? (_a3.when = _whenHasLength);
  inst._zod.check = (payload) => {
    const input2 = payload.value;
    const units = input2.length;
    const length = typeof input2 === "string" && units >= def.length && units <= def.length * 2 ? codePointLength(input2) : units;
    if (length === def.length)
      return;
    const origin = getLengthableOrigin(input2);
    const tooBig = length > def.length;
    payload.issues.push({
      origin,
      ...tooBig ? { code: "too_big", maximum: def.length } : { code: "too_small", minimum: def.length },
      inclusive: true,
      exact: true,
      input: payload.value,
      inst,
      continue: !def.abort
    });
  };
});
var $ZodCheckStringFormat = /* @__PURE__ */ $constructor("$ZodCheckStringFormat", (inst, def) => {
  var _a3, _b;
  $ZodCheck.init(inst, def);
  if (def.pattern)
    (_a3 = inst._zod).check ?? (_a3.check = (payload) => {
      def.pattern.lastIndex = 0;
      if (def.pattern.test(payload.value))
        return;
      payload.issues.push({
        origin: "string",
        code: "invalid_format",
        format: def.format,
        input: payload.value,
        ...def.pattern ? { pattern: def.pattern.toString() } : {},
        inst,
        continue: !def.abort
      });
    });
  else
    (_b = inst._zod).check ?? (_b.check = () => {
    });
});
var $ZodCheckRegex = /* @__PURE__ */ $constructor("$ZodCheckRegex", (inst, def) => {
  $ZodCheckStringFormat.init(inst, def);
  inst._zod.check = (payload) => {
    def.pattern.lastIndex = 0;
    if (def.pattern.test(payload.value))
      return;
    payload.issues.push({
      origin: "string",
      code: "invalid_format",
      format: "regex",
      input: payload.value,
      pattern: def.pattern.toString(),
      inst,
      continue: !def.abort
    });
  };
});
var $ZodCheckLowerCase = /* @__PURE__ */ $constructor("$ZodCheckLowerCase", (inst, def) => {
  def.pattern ?? (def.pattern = lowercase);
  $ZodCheckStringFormat.init(inst, def);
});
var $ZodCheckUpperCase = /* @__PURE__ */ $constructor("$ZodCheckUpperCase", (inst, def) => {
  def.pattern ?? (def.pattern = uppercase);
  $ZodCheckStringFormat.init(inst, def);
});
var $ZodCheckIncludes = /* @__PURE__ */ $constructor("$ZodCheckIncludes", (inst, def) => {
  $ZodCheck.init(inst, def);
  const escapedRegex = escapeRegex(def.includes);
  const pattern = new RegExp(typeof def.position === "number" ? `^.{${def.position},}${escapedRegex}` : escapedRegex);
  def.pattern = pattern;
  inst._zod.check = (payload) => {
    if (payload.value.includes(def.includes, def.position))
      return;
    payload.issues.push({
      origin: "string",
      code: "invalid_format",
      format: "includes",
      includes: def.includes,
      input: payload.value,
      inst,
      continue: !def.abort
    });
  };
});
var $ZodCheckStartsWith = /* @__PURE__ */ $constructor("$ZodCheckStartsWith", (inst, def) => {
  $ZodCheck.init(inst, def);
  const pattern = new RegExp(`^${escapeRegex(def.prefix)}.*`);
  def.pattern ?? (def.pattern = pattern);
  inst._zod.check = (payload) => {
    if (payload.value.startsWith(def.prefix))
      return;
    payload.issues.push({
      origin: "string",
      code: "invalid_format",
      format: "starts_with",
      prefix: def.prefix,
      input: payload.value,
      inst,
      continue: !def.abort
    });
  };
});
var $ZodCheckEndsWith = /* @__PURE__ */ $constructor("$ZodCheckEndsWith", (inst, def) => {
  $ZodCheck.init(inst, def);
  const pattern = new RegExp(`.*${escapeRegex(def.suffix)}$`);
  def.pattern ?? (def.pattern = pattern);
  inst._zod.check = (payload) => {
    if (payload.value.endsWith(def.suffix))
      return;
    payload.issues.push({
      origin: "string",
      code: "invalid_format",
      format: "ends_with",
      suffix: def.suffix,
      input: payload.value,
      inst,
      continue: !def.abort
    });
  };
});
function handleCheckPropertyResult(result, payload, property) {
  if (result.issues.length) {
    payload.issues.push(...prefixIssues(property, result.issues));
  }
}
var $ZodCheckProperty = /* @__PURE__ */ $constructor("$ZodCheckProperty", (inst, def) => {
  $ZodCheck.init(inst, def);
  inst._zod.check = (payload) => {
    const result = def.schema._zod.run({
      value: payload.value[def.property],
      issues: []
    }, {});
    if (result instanceof Promise) {
      return result.then((result2) => handleCheckPropertyResult(result2, payload, def.property));
    }
    handleCheckPropertyResult(result, payload, def.property);
    return;
  };
});
var $ZodCheckProperties = /* @__PURE__ */ $constructor("$ZodCheckProperties", (inst, def) => {
  $ZodCheck.init(inst, def);
  hide(inst, Symbol.iterator, function* () {
    yield inst;
  });
  let entries;
  inst._zod.check = (payload) => {
    if (payload.value == null) {
      payload.issues.push({ expected: "object", code: "invalid_type", input: payload.value, inst });
      return void 0;
    }
    entries ?? (entries = Reflect.ownKeys(def.shape).map((key) => [key, def.shape[key]]));
    const input2 = payload.value;
    let proms;
    for (const [key, schema] of entries) {
      const result = schema._zod.run({ value: input2[key], issues: [] }, {});
      if (result instanceof Promise) {
        proms ?? (proms = []);
        proms.push(result.then((result2) => handleCheckPropertyResult(result2, payload, key)));
      } else {
        handleCheckPropertyResult(result, payload, key);
      }
    }
    if (proms)
      return Promise.all(proms).then(() => void 0);
    return void 0;
  };
});
var $ZodCheckMimeType = /* @__PURE__ */ $constructor("$ZodCheckMimeType", (inst, def) => {
  $ZodCheck.init(inst, def);
  const mimeSet = new Set(def.mime);
  inst._zod.check = (payload) => {
    if (mimeSet.has(payload.value.type))
      return;
    payload.issues.push({
      code: "invalid_value",
      values: def.mime,
      input: payload.value.type,
      inst,
      continue: !def.abort
    });
  };
});
var $ZodCheckOverwrite = /* @__PURE__ */ $constructor("$ZodCheckOverwrite", (inst, def) => {
  $ZodCheck.init(inst, def);
  inst._zod.check = (payload) => {
    payload.value = def.tx(payload.value);
  };
});

// tools/compiler/node_modules/zod/v4/core/doc.js
var Doc = class {
  constructor(args = [], closed = {}) {
    this.content = [];
    this.indent = 0;
    this.args = args;
    this.closed = closed;
  }
  // the compiler catches a child's throw and keeps writing into this doc, so the indent has to unwind with it
  indented(fn) {
    this.indent += 1;
    try {
      fn(this);
    } finally {
      this.indent -= 1;
    }
  }
  write(arg) {
    if (typeof arg === "function") {
      arg(this, { execution: "sync" });
      arg(this, { execution: "async" });
      return;
    }
    const content = arg;
    const lines = content.split("\n").filter((x) => x);
    const minIndent = Math.min(...lines.map((x) => x.length - x.trimStart().length));
    const dedented = lines.map((x) => x.slice(minIndent)).map((x) => " ".repeat(this.indent * 2) + x);
    for (const line of dedented) {
      this.content.push(line);
    }
  }
  compile() {
    const F = Function;
    const content = this?.content ?? [``];
    const factory = new F(...Object.keys(this.closed), `return function (${this.args.join(", ")}) {
${content.join("\n")}
};`);
    return factory(...Object.values(this.closed));
  }
};

// tools/compiler/node_modules/zod/v4/core/versions.js
var version = {
  major: 4,
  minor: 6,
  patch: 7
};

// tools/compiler/node_modules/zod/v4/core/schemas.js
var $ZodType = /* @__PURE__ */ $constructor("$ZodType", (inst, def) => {
  var _a3;
  inst ?? (inst = {});
  inst._zod.def = def;
  inst._zod.bag = inst._zod.bag || {};
  inst._zod.version = version;
  const defChecks = inst._zod.def.checks;
  const checks = inst._zod.traits.has("$ZodCheck") ? [inst, ...defChecks ?? []] : defChecks?.length ? [...defChecks] : [];
  for (const ch of checks) {
    for (const fn of ch._zod.onattach) {
      fn(inst);
    }
  }
  if (checks.length === 0) {
    (_a3 = inst._zod).deferred ?? (_a3.deferred = []);
    inst._zod.deferred?.push(() => {
      inst._zod.run = inst._zod.parse;
    });
  } else {
    const runChecks = (payload, checks2, ctx) => {
      if (payload.memo)
        return payload;
      let isAborted = aborted(payload);
      let asyncResult;
      for (const ch of checks2) {
        if (ch._zod.def.when) {
          if (explicitlyAborted(payload))
            continue;
          const shouldRun = ch._zod.def.when(payload);
          if (!shouldRun)
            continue;
        } else if (isAborted) {
          continue;
        }
        const currLen = payload.issues.length;
        const _ = ch._zod.check(payload);
        if (_ instanceof Promise && ctx?.async === false) {
          throw new $ZodAsyncError();
        }
        if (asyncResult || _ instanceof Promise) {
          asyncResult = (asyncResult ?? Promise.resolve()).then(async () => {
            await _;
            const nextLen = payload.issues.length;
            if (nextLen === currLen)
              return;
            attachSchema(payload.issues, currLen, inst);
            if (!isAborted)
              isAborted = aborted(payload, currLen);
          });
        } else {
          const nextLen = payload.issues.length;
          if (nextLen === currLen)
            continue;
          attachSchema(payload.issues, currLen, inst);
          if (!isAborted)
            isAborted = aborted(payload, currLen);
        }
      }
      if (asyncResult) {
        return asyncResult.then(() => {
          return payload;
        });
      }
      return payload;
    };
    const handleCanaryResult = (canary, payload, ctx) => {
      if (aborted(canary)) {
        canary.aborted = true;
        return canary;
      }
      const checkResult = runChecks(payload, checks, ctx);
      if (checkResult instanceof Promise) {
        if (ctx.async === false)
          throw new $ZodAsyncError();
        return checkResult.then((checkResult2) => inst._zod.parse(checkResult2, ctx));
      }
      return inst._zod.parse(checkResult, ctx);
    };
    inst._zod.run = (payload, ctx) => {
      if (ctx.skipChecks) {
        return inst._zod.parse(payload, ctx);
      }
      if (ctx.direction === "backward") {
        const canary = inst._zod.parse({ value: payload.value, issues: [] }, { ...ctx, skipChecks: true });
        if (canary instanceof Promise) {
          return canary.then((canary2) => {
            return handleCanaryResult(canary2, payload, ctx);
          });
        }
        return handleCanaryResult(canary, payload, ctx);
      }
      const result = inst._zod.parse(payload, ctx);
      if (result instanceof Promise) {
        if (ctx.async === false)
          throw new $ZodAsyncError();
        return result.then((result2) => runChecks(result2, checks, ctx));
      }
      return runChecks(result, checks, ctx);
    };
  }
}, {
  // Wrappers extend this by installing a richer factory over it; reading it eagerly would defeat the laziness.
  get "~standard"() {
    return hide(this, "~standard", standardProps(this));
  },
  set "~standard"(value) {
    own(this, "~standard", value);
  }
});
var toStandardResult = (r, ctx) => r.issues.length ? { issues: r.issues.map((iss) => finalizeIssue(iss, ctx, config())) } : { value: r.value };
async function validateAsync2(inst, value) {
  const ctx = { async: true };
  return toStandardResult(await inst._zod.run({ value, issues: [] }, ctx), ctx);
}
function standardProps(inst) {
  return {
    validate: (value) => {
      const ctx = { async: false };
      try {
        const r = inst._zod.run({ value, issues: [] }, ctx);
        if (!(r instanceof Promise))
          return toStandardResult(r, ctx);
      } catch (_) {
      }
      return validateAsync2(inst, value);
    },
    vendor: "zod",
    version: 1
  };
}
var $ZodString = /* @__PURE__ */ $constructor("$ZodString", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.pattern = def.pattern ?? anyString;
  inst._zod.parse = (payload, _) => {
    if (def.coerce)
      try {
        payload.value = String(payload.value);
      } catch (_2) {
      }
    if (typeof payload.value === "string")
      return payload;
    payload.issues.push({
      expected: "string",
      code: "invalid_type",
      input: payload.value,
      inst
    });
    return payload;
  };
});
var $ZodStringFormat = /* @__PURE__ */ $constructor("$ZodStringFormat", (inst, def) => {
  $ZodCheckStringFormat.init(inst, def);
  $ZodString.init(inst, def);
});
var $ZodGUID = /* @__PURE__ */ $constructor("$ZodGUID", (inst, def) => {
  def.pattern ?? (def.pattern = guid);
  $ZodStringFormat.init(inst, def);
});
var $ZodUUID = /* @__PURE__ */ $constructor("$ZodUUID", (inst, def) => {
  if (def.version) {
    const versionMap = {
      v1: 1,
      v2: 2,
      v3: 3,
      v4: 4,
      v5: 5,
      v6: 6,
      v7: 7,
      v8: 8
    };
    const v = versionMap[def.version];
    if (v === void 0)
      throw new Error(`Invalid UUID version: "${def.version}"`);
    def.pattern ?? (def.pattern = uuid(v));
  } else
    def.pattern ?? (def.pattern = uuid());
  $ZodStringFormat.init(inst, def);
});
var $ZodEmail = /* @__PURE__ */ $constructor("$ZodEmail", (inst, def) => {
  def.pattern ?? (def.pattern = email);
  $ZodStringFormat.init(inst, def);
});
var URL_BAD_FORMAT = 1;
var URL_UNPARSEABLE = 2;
function canParseURL(input2) {
  try {
    if (typeof URL !== "undefined" && typeof URL.canParse === "function")
      return URL.canParse(input2);
    new URL(input2);
    return true;
  } catch {
    return false;
  }
}
function validateURL(trimmed, def) {
  if (!("normalize" in def) && !("hostname" in def) && !("protocol" in def)) {
    return canParseURL(trimmed) || URL_UNPARSEABLE;
  }
  return parseURLObject(trimmed, def);
}
function parseURLObject(trimmed, def) {
  if (!def.normalize && def.protocol?.source === httpProtocol.source && !/^https?:\/\//i.test(trimmed)) {
    return URL_BAD_FORMAT;
  }
  try {
    if (typeof URL !== "undefined") {
      const URLStatic = URL;
      if (typeof URLStatic.parse === "function")
        return URLStatic.parse(trimmed) ?? URL_UNPARSEABLE;
    }
    return new URL(trimmed);
  } catch {
    return URL_UNPARSEABLE;
  }
}
var asciiTabOrNewline = /[\t\n\r]/g;
function stripTabAndNewline(value) {
  return value.replace(asciiTabOrNewline, "");
}
function urlHostnameOk(url2, hostname3) {
  hostname3.lastIndex = 0;
  return hostname3.test(url2.hostname);
}
function urlProtocolOk(url2, protocol) {
  protocol.lastIndex = 0;
  return protocol.test(url2.protocol.endsWith(":") ? url2.protocol.slice(0, -1) : url2.protocol);
}
var $ZodURL = /* @__PURE__ */ $constructor("$ZodURL", (inst, def) => {
  $ZodStringFormat.init(inst, def);
  inst._zod.check = (payload) => {
    try {
      const trimmed = payload.value.trim();
      const url2 = validateURL(trimmed, def);
      if (url2 === URL_BAD_FORMAT) {
        payload.issues.push({
          code: "invalid_format",
          format: "url",
          note: "Invalid URL format",
          input: payload.value,
          inst,
          continue: !def.abort
        });
        return;
      }
      if (url2 === URL_UNPARSEABLE) {
        payload.issues.push({
          code: "invalid_format",
          format: "url",
          input: payload.value,
          inst,
          continue: !def.abort
        });
        return;
      }
      if (url2 === true) {
        payload.value = stripTabAndNewline(trimmed);
        return;
      }
      if (def.hostname && !urlHostnameOk(url2, def.hostname)) {
        payload.issues.push({
          code: "invalid_format",
          format: "url",
          note: "Invalid hostname",
          pattern: def.hostname.source,
          input: payload.value,
          inst,
          continue: !def.abort
        });
      }
      if (def.protocol && !urlProtocolOk(url2, def.protocol)) {
        payload.issues.push({
          code: "invalid_format",
          format: "url",
          note: "Invalid protocol",
          pattern: def.protocol.source,
          input: payload.value,
          inst,
          continue: !def.abort
        });
      }
      payload.value = def.normalize ? url2.href : stripTabAndNewline(trimmed);
      return;
    } catch (_) {
      payload.issues.push({
        code: "invalid_format",
        format: "url",
        input: payload.value,
        inst,
        continue: !def.abort
      });
    }
  };
});
var $ZodEmoji = /* @__PURE__ */ $constructor("$ZodEmoji", (inst, def) => {
  def.pattern ?? (def.pattern = emoji());
  $ZodStringFormat.init(inst, def);
});
var $ZodNanoID = /* @__PURE__ */ $constructor("$ZodNanoID", (inst, def) => {
  if (def.length !== void 0 && (!Number.isInteger(def.length) || def.length < 1))
    throw new Error(`Invalid nanoid length: ${def.length}`);
  def.pattern ?? (def.pattern = def.length === void 0 ? nanoid : nanoidOfLength(def.length));
  $ZodStringFormat.init(inst, def);
});
var $ZodCUID = /* @__PURE__ */ $constructor("$ZodCUID", (inst, def) => {
  def.pattern ?? (def.pattern = cuid);
  $ZodStringFormat.init(inst, def);
});
var $ZodCUID2 = /* @__PURE__ */ $constructor("$ZodCUID2", (inst, def) => {
  def.pattern ?? (def.pattern = cuid2);
  $ZodStringFormat.init(inst, def);
});
var $ZodULID = /* @__PURE__ */ $constructor("$ZodULID", (inst, def) => {
  def.pattern ?? (def.pattern = ulid);
  $ZodStringFormat.init(inst, def);
});
var $ZodXID = /* @__PURE__ */ $constructor("$ZodXID", (inst, def) => {
  def.pattern ?? (def.pattern = xid);
  $ZodStringFormat.init(inst, def);
});
var $ZodKSUID = /* @__PURE__ */ $constructor("$ZodKSUID", (inst, def) => {
  def.pattern ?? (def.pattern = ksuid);
  $ZodStringFormat.init(inst, def);
});
var $ZodISODateTime = /* @__PURE__ */ $constructor("$ZodISODateTime", (inst, def) => {
  def.pattern ?? (def.pattern = datetime(def));
  $ZodStringFormat.init(inst, def);
});
var $ZodISODate = /* @__PURE__ */ $constructor("$ZodISODate", (inst, def) => {
  def.pattern ?? (def.pattern = date);
  $ZodStringFormat.init(inst, def);
});
var $ZodISOTime = /* @__PURE__ */ $constructor("$ZodISOTime", (inst, def) => {
  def.pattern ?? (def.pattern = time(def));
  $ZodStringFormat.init(inst, def);
});
var $ZodISODuration = /* @__PURE__ */ $constructor("$ZodISODuration", (inst, def) => {
  def.pattern ?? (def.pattern = duration);
  $ZodStringFormat.init(inst, def);
});
var $ZodIPv4 = /* @__PURE__ */ $constructor("$ZodIPv4", (inst, def) => {
  def.pattern ?? (def.pattern = ipv4);
  $ZodStringFormat.init(inst, def);
});
var ipv6Alphabet = /^[0-9a-fA-F:.]+$/;
function isValidIPv6(value) {
  if (!ipv6Alphabet.test(value))
    return false;
  return canParseURL(`http://[${value}]`);
}
var $ZodIPv6 = /* @__PURE__ */ $constructor("$ZodIPv6", (inst, def) => {
  def.pattern ?? (def.pattern = ipv6);
  $ZodStringFormat.init(inst, def);
  inst._zod.check = (payload) => {
    if (!isValidIPv6(payload.value)) {
      payload.issues.push({
        code: "invalid_format",
        format: "ipv6",
        input: payload.value,
        inst,
        continue: !def.abort
      });
    }
  };
});
var $ZodMAC = /* @__PURE__ */ $constructor("$ZodMAC", (inst, def) => {
  def.pattern ?? (def.pattern = mac(def.delimiter));
  $ZodStringFormat.init(inst, def);
});
var $ZodCIDRv4 = /* @__PURE__ */ $constructor("$ZodCIDRv4", (inst, def) => {
  def.pattern ?? (def.pattern = cidrv4);
  $ZodStringFormat.init(inst, def);
});
function isValidCIDRv6(value) {
  const parts = value.split("/");
  if (parts.length !== 2)
    return false;
  const [address, prefix] = parts;
  if (!prefix)
    return false;
  const prefixNum = Number(prefix);
  if (`${prefixNum}` !== prefix)
    return false;
  if (prefixNum < 0 || prefixNum > 128)
    return false;
  return isValidIPv6(address);
}
var $ZodCIDRv6 = /* @__PURE__ */ $constructor("$ZodCIDRv6", (inst, def) => {
  def.pattern ?? (def.pattern = cidrv6);
  $ZodStringFormat.init(inst, def);
  inst._zod.check = (payload) => {
    if (!isValidCIDRv6(payload.value)) {
      payload.issues.push({
        code: "invalid_format",
        format: "cidrv6",
        input: payload.value,
        inst,
        continue: !def.abort
      });
    }
  };
});
function isValidBase64(data) {
  if (data === "")
    return true;
  if (/\s/.test(data))
    return false;
  if (data.length % 4 !== 0)
    return false;
  try {
    atob(data);
    return true;
  } catch {
    return false;
  }
}
var base64Charset = /^[0-9a-zA-Z+/]*={0,2}$/;
var $ZodBase64 = /* @__PURE__ */ $constructor("$ZodBase64", (inst, def) => {
  def.pattern ?? (def.pattern = base64Charset);
  $ZodStringFormat.init(inst, def);
  inst._zod.check = (payload) => {
    if (isValidBase64(payload.value))
      return;
    payload.issues.push({
      code: "invalid_format",
      format: "base64",
      input: payload.value,
      inst,
      continue: !def.abort
    });
  };
});
var base64urlCharset = /^[A-Za-z0-9_-]*$/;
function isValidBase64URL(data) {
  if (!base64urlCharset.test(data))
    return false;
  const base643 = data.replace(/[-_]/g, (c) => c === "-" ? "+" : "/");
  const padded = base643.padEnd(Math.ceil(base643.length / 4) * 4, "=");
  return isValidBase64(padded);
}
var $ZodBase64URL = /* @__PURE__ */ $constructor("$ZodBase64URL", (inst, def) => {
  def.pattern ?? (def.pattern = base64urlCharset);
  $ZodStringFormat.init(inst, def);
  inst._zod.check = (payload) => {
    if (isValidBase64URL(payload.value))
      return;
    payload.issues.push({
      code: "invalid_format",
      format: "base64url",
      input: payload.value,
      inst,
      continue: !def.abort
    });
  };
});
var $ZodE164 = /* @__PURE__ */ $constructor("$ZodE164", (inst, def) => {
  def.pattern ?? (def.pattern = e164);
  $ZodStringFormat.init(inst, def);
});
var CC_SANITIZE = /[- ]/g;
function isLuhnAlgo(digits) {
  let length = digits.length;
  let bit = 1;
  let sum = 0;
  while (length) {
    const value = digits.charCodeAt(--length) - 48;
    bit ^= 1;
    sum += bit ? [0, 2, 4, 6, 8, 1, 3, 5, 7, 9][value] : value;
  }
  return sum % 10 === 0;
}
function isValidCreditCard(input2) {
  if (!creditCard.test(input2))
    return false;
  return isLuhnAlgo(input2.replace(CC_SANITIZE, ""));
}
var $ZodCreditCard = /* @__PURE__ */ $constructor("$ZodCreditCard", (inst, def) => {
  def.pattern ?? (def.pattern = creditCard);
  $ZodStringFormat.init(inst, def);
  inst._zod.check = (payload) => {
    if (isValidCreditCard(payload.value))
      return;
    payload.issues.push({
      code: "invalid_format",
      format: "credit_card",
      input: payload.value,
      inst,
      continue: !def.abort
    });
  };
});
function isIso7064Mod97(iban3) {
  let remainder = 0;
  const len = iban3.length;
  for (let i = 4; i < len; i++) {
    const code = iban3.charCodeAt(i);
    remainder = (code >= 65 ? remainder * 100 + (code - 55) : remainder * 10 + (code - 48)) % 97;
  }
  for (let i = 0; i < 4; i++) {
    const code = iban3.charCodeAt(i);
    remainder = (code >= 65 ? remainder * 100 + (code - 55) : remainder * 10 + (code - 48)) % 97;
  }
  return remainder === 1;
}
function isValidIBAN(input2) {
  if (!iban.test(input2))
    return false;
  return isIso7064Mod97(input2);
}
var $ZodIBAN = /* @__PURE__ */ $constructor("$ZodIBAN", (inst, def) => {
  def.pattern ?? (def.pattern = iban);
  $ZodStringFormat.init(inst, def);
  inst._zod.check = (payload) => {
    if (isValidIBAN(payload.value))
      return;
    payload.issues.push({
      code: "invalid_format",
      format: "iban",
      input: payload.value,
      inst,
      continue: !def.abort
    });
  };
});
function isValidJWT(token, algorithm = null) {
  try {
    const tokensParts = token.split(".");
    if (tokensParts.length !== 3)
      return false;
    const [header] = tokensParts;
    if (!header)
      return false;
    const parsedHeader = JSON.parse(atob(header));
    if ("typ" in parsedHeader && parsedHeader?.typ !== "JWT")
      return false;
    if (!parsedHeader.alg)
      return false;
    if (algorithm && (!("alg" in parsedHeader) || parsedHeader.alg !== algorithm))
      return false;
    return true;
  } catch {
    return false;
  }
}
var $ZodJWT = /* @__PURE__ */ $constructor("$ZodJWT", (inst, def) => {
  $ZodStringFormat.init(inst, def);
  inst._zod.check = (payload) => {
    if (isValidJWT(payload.value, def.alg))
      return;
    payload.issues.push({
      code: "invalid_format",
      format: "jwt",
      input: payload.value,
      inst,
      continue: !def.abort
    });
  };
});
var $ZodCustomStringFormat = /* @__PURE__ */ $constructor("$ZodCustomStringFormat", (inst, def) => {
  $ZodStringFormat.init(inst, def);
  inst._zod.check = (payload) => {
    if (def.fn(payload.value))
      return;
    payload.issues.push({
      code: "invalid_format",
      format: def.format,
      input: payload.value,
      inst,
      continue: !def.abort
    });
  };
});
var $ZodNumber = /* @__PURE__ */ $constructor("$ZodNumber", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.pattern = number;
  inst._zod.parse = (payload, _ctx) => {
    if (def.coerce)
      try {
        payload.value = Number(payload.value);
      } catch (_) {
      }
    const input2 = payload.value;
    if (typeof input2 === "number" && !Number.isNaN(input2) && Number.isFinite(input2)) {
      return payload;
    }
    const received = typeof input2 === "number" ? Number.isNaN(input2) ? "NaN" : !Number.isFinite(input2) ? String(input2) : void 0 : void 0;
    payload.issues.push({
      expected: "number",
      code: "invalid_type",
      input: input2,
      inst,
      ...received ? { received } : {}
    });
    return payload;
  };
});
var $ZodNumberFormat = /* @__PURE__ */ $constructor("$ZodNumberFormat", (inst, def) => {
  $ZodCheckNumberFormat.init(inst, def);
  $ZodNumber.init(inst, def);
});
var $ZodBoolean = /* @__PURE__ */ $constructor("$ZodBoolean", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.pattern = boolean;
  inst._zod.parse = (payload, _ctx) => {
    if (def.coerce)
      try {
        payload.value = Boolean(payload.value);
      } catch (_) {
      }
    const input2 = payload.value;
    if (typeof input2 === "boolean")
      return payload;
    payload.issues.push({
      expected: "boolean",
      code: "invalid_type",
      input: input2,
      inst
    });
    return payload;
  };
});
var $ZodBigInt = /* @__PURE__ */ $constructor("$ZodBigInt", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.pattern = bigint;
  inst._zod.parse = (payload, _ctx) => {
    if (def.coerce)
      try {
        payload.value = BigInt(payload.value);
      } catch (_) {
      }
    if (typeof payload.value === "bigint")
      return payload;
    payload.issues.push({
      expected: "bigint",
      code: "invalid_type",
      input: payload.value,
      inst
    });
    return payload;
  };
});
var $ZodBigIntFormat = /* @__PURE__ */ $constructor("$ZodBigIntFormat", (inst, def) => {
  $ZodCheckBigIntFormat.init(inst, def);
  $ZodBigInt.init(inst, def);
});
var $ZodSymbol = /* @__PURE__ */ $constructor("$ZodSymbol", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.parse = (payload, _ctx) => {
    const input2 = payload.value;
    if (typeof input2 === "symbol")
      return payload;
    payload.issues.push({
      expected: "symbol",
      code: "invalid_type",
      input: input2,
      inst
    });
    return payload;
  };
});
var $ZodUndefined = /* @__PURE__ */ $constructor("$ZodUndefined", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.pattern = _undefined;
  inst._zod.values = /* @__PURE__ */ new Set([void 0]);
  inst._zod.parse = (payload, _ctx) => {
    const input2 = payload.value;
    if (typeof input2 === "undefined")
      return payload;
    payload.issues.push({
      expected: "undefined",
      code: "invalid_type",
      input: input2,
      inst
    });
    return payload;
  };
});
var $ZodNull = /* @__PURE__ */ $constructor("$ZodNull", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.pattern = _null;
  inst._zod.values = /* @__PURE__ */ new Set([null]);
  inst._zod.parse = (payload, _ctx) => {
    const input2 = payload.value;
    if (input2 === null)
      return payload;
    payload.issues.push({
      expected: "null",
      code: "invalid_type",
      input: input2,
      inst
    });
    return payload;
  };
});
var $ZodAny = /* @__PURE__ */ $constructor("$ZodAny", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.parse = (payload) => payload;
});
var $ZodUnknown = /* @__PURE__ */ $constructor("$ZodUnknown", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.parse = (payload) => payload;
});
var $ZodNever = /* @__PURE__ */ $constructor("$ZodNever", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.parse = (payload, _ctx) => {
    payload.issues.push({
      expected: "never",
      code: "invalid_type",
      input: payload.value,
      inst
    });
    return payload;
  };
});
var $ZodVoid = /* @__PURE__ */ $constructor("$ZodVoid", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.parse = (payload, _ctx) => {
    const input2 = payload.value;
    if (typeof input2 === "undefined")
      return payload;
    payload.issues.push({
      expected: "void",
      code: "invalid_type",
      input: input2,
      inst
    });
    return payload;
  };
});
var $ZodDate = /* @__PURE__ */ $constructor("$ZodDate", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.parse = (payload, _ctx) => {
    if (def.coerce) {
      try {
        payload.value = new Date(payload.value);
      } catch (_err) {
      }
    }
    const input2 = payload.value;
    const isDate = input2 instanceof Date;
    const isValidDate = isDate && !Number.isNaN(input2.getTime());
    if (isValidDate)
      return payload;
    payload.issues.push({
      expected: "date",
      code: "invalid_type",
      input: input2,
      ...isDate ? { received: "Invalid Date" } : {},
      inst
    });
    return payload;
  };
});
function capSize(inst, size) {
  const caps = sizeCaps(inst._zod.def.checks);
  if (!caps.length)
    return;
  const cap = Math.min(...caps.map((c) => c[0]));
  const parse3 = inst._zod.parse;
  inst._zod.parse = (payload, ctx) => {
    const n = size(payload.value);
    if (n > cap && !ctx?.skipChecks && ctx?.direction !== "backward") {
      for (const [max, ch] of sizeCaps(inst._zod.def.checks)) {
        if (n > max && ch._zod.def.when(payload)) {
          const start = payload.issues.length;
          ch._zod.check(payload);
          payload.issues[start].continue = false;
          attachSchema(payload.issues, start, inst);
          return payload;
        }
      }
    }
    return parse3(payload, ctx);
  };
}
var arraySize = (input2) => Array.isArray(input2) ? input2.length : -1;
var mapSize = (input2) => input2 instanceof Map ? input2.size : -1;
var setSize = (input2) => input2 instanceof Set ? input2.size : -1;
function handleArrayResult(result, final, index) {
  if (result.issues.length) {
    final.issues.push(...prefixIssues(index, result.issues));
  }
  final.value[index] = result.value;
}
var $ZodArray = /* @__PURE__ */ $constructor("$ZodArray", (inst, def) => {
  $ZodType.init(inst, def);
  const memo2 = globalConfig.memoizer;
  memo2?.attach(inst);
  inst._zod.parse = (payload, ctx) => {
    const input2 = payload.value;
    if (!Array.isArray(input2)) {
      payload.issues.push({
        expected: "array",
        code: "invalid_type",
        input: input2,
        inst
      });
      return payload;
    }
    payload.value = memo2 ? memo2.alloc(inst, payload, Array(input2.length), ctx) : Array(input2.length);
    const proms = [];
    const abortEarly = ctx?.abortEarly;
    for (let i = 0; i < input2.length; i++) {
      const item = input2[i];
      const result = def.element._zod.run({
        value: item,
        issues: []
      }, ctx);
      if (result instanceof Promise) {
        proms.push(result.then((result2) => handleArrayResult(result2, payload, i)));
      } else {
        handleArrayResult(result, payload, i);
        if (abortEarly && result.issues.length !== 0 && aborted(result))
          break;
      }
    }
    if (proms.length) {
      return Promise.all(proms).then(() => payload);
    }
    return payload;
  };
  capSize(inst, arraySize);
});
function handlePropertyResult(result, final, key, input2, optin, optout) {
  const isPresent = key in input2;
  const isOptionalOut = optout === "optional";
  if (!isPresent && isOptionalOut && optin === "optional") {
    return;
  }
  if (result.issues.length) {
    if (optin !== void 0 && isOptionalOut && !isPresent) {
      return;
    }
    final.issues.push(...prefixIssues(key, result.issues));
  }
  if (!isPresent && optin === void 0) {
    if (!result.issues.length) {
      final.issues.push({
        code: "invalid_type",
        expected: "nonoptional",
        input: void 0,
        path: [key]
      });
    }
    return;
  }
  if (result.value === void 0) {
    if (isPresent || optin === "defaulted" && !isOptionalOut) {
      final.value[key] = void 0;
    }
  } else {
    final.value[key] = result.value;
  }
}
var NO_SYMBOL_KEYS = [];
function normalizeDef(def) {
  const keys = Object.keys(def.shape);
  const ownSymbols = Object.getOwnPropertySymbols(def.shape);
  const symbolKeys = ownSymbols.length ? ownSymbols : NO_SYMBOL_KEYS;
  const allKeys = symbolKeys.length ? [...keys, ...symbolKeys] : keys;
  for (const k of allKeys) {
    if (!def.shape?.[k]?._zod?.traits?.has("$ZodType")) {
      throw new Error(`Invalid element at key "${String(k)}": expected a Zod schema`);
    }
  }
  const okeys = optionalKeys(def.shape);
  return {
    ...def,
    allKeys,
    symbolKeys,
    // string-only: handleCatchall matches it against `for...in`, which never yields a symbol
    keySet: new Set(keys),
    numKeys: keys.length,
    optionalKeys: new Set(okeys)
  };
}
function handleCatchall(proms, input2, payload, ctx, def, inst, abortEarly) {
  const unrecognized = [];
  const keySet = def.keySet;
  const _catchall = def.catchall._zod;
  const t = _catchall.def.type;
  const optin = _catchall.optin;
  const optout = _catchall.optout;
  let seen = 0;
  for (const key in input2) {
    if (abortEarly && payload.issues.length !== seen) {
      if (aborted(payload, seen))
        break;
      seen = payload.issues.length;
    }
    if (keySet.has(key))
      continue;
    if (key === "__proto__") {
      if (t === "never")
        unrecognized.push(key);
      continue;
    }
    if (t === "never") {
      unrecognized.push(key);
      continue;
    }
    const r = _catchall.run({ value: input2[key], issues: [] }, ctx);
    if (r instanceof Promise) {
      proms.push(r.then((r2) => handlePropertyResult(r2, payload, key, input2, optin, optout)));
    } else {
      handlePropertyResult(r, payload, key, input2, optin, optout);
    }
  }
  if (unrecognized.length) {
    payload.issues.push({
      code: "unrecognized_keys",
      keys: unrecognized,
      input: input2,
      inst,
      // Describes the shape of the input, not the validity of the parsed value, so it never aborts. The parse still fails; the schema's own checks just get to run first, and an enclosing intersection can reconcile the key against a sibling operand.
      continue: true
    });
  }
  if (!proms.length)
    return payload;
  return Promise.all(proms).then(() => {
    return payload;
  });
}
var $ZodObject = /* @__PURE__ */ $constructor("$ZodObject", (inst, def) => {
  $ZodType.init(inst, def);
  const desc = Object.getOwnPropertyDescriptor(def, "shape");
  const sh = desc?.get ? desc.get.raw : def.shape ?? {};
  if (sh) {
    const get = () => {
      const newSh = { ...sh };
      Object.defineProperty(def, "shape", { value: newSh });
      get.raw = newSh;
      return newSh;
    };
    get.raw = sh;
    Object.defineProperty(def, "shape", { get });
  }
  const _normalized = cached(() => normalizeDef(def));
  defineLazyInternal(inst, "propValues", (zod) => {
    const shape = zod.def.shape;
    const propValues = {};
    for (const key in shape) {
      const field = shape[key]._zod;
      if (field.values) {
        if (!Object.prototype.hasOwnProperty.call(propValues, key)) {
          assignProp(propValues, key, /* @__PURE__ */ new Set());
        }
        for (const v of field.values)
          propValues[key].add(v);
        if (field.optin !== void 0)
          propValues[key].add(void 0);
      }
    }
    return propValues;
  });
  const isObject2 = isObject;
  const catchall = def.catchall;
  let value;
  const memo2 = globalConfig.memoizer;
  memo2?.attach(inst);
  inst._zod.parse = (payload, ctx) => {
    value ?? (value = _normalized.value);
    const input2 = payload.value;
    if (!isObject2(input2)) {
      payload.issues.push({
        expected: "object",
        code: "invalid_type",
        input: input2,
        inst
      });
      return payload;
    }
    payload.value = memo2 ? memo2.alloc(inst, payload, {}, ctx) : {};
    const proms = [];
    const shape = value.shape;
    const abortEarly = ctx?.abortEarly;
    let seen = payload.issues.length;
    for (const key of value.allKeys) {
      if (abortEarly && payload.issues.length !== seen) {
        if (aborted(payload, seen))
          break;
        seen = payload.issues.length;
      }
      if (key === "__proto__")
        continue;
      const el = shape[key];
      const optin = el._zod.optin;
      const optout = el._zod.optout;
      const r = el._zod.run({ value: input2[key], issues: [] }, ctx);
      if (r instanceof Promise) {
        proms.push(r.then((r2) => handlePropertyResult(r2, payload, key, input2, optin, optout)));
      } else {
        handlePropertyResult(r, payload, key, input2, optin, optout);
      }
    }
    if (!catchall) {
      return proms.length ? Promise.all(proms).then(() => payload) : payload;
    }
    return handleCatchall(proms, input2, payload, ctx, _normalized.value, inst, abortEarly === true);
  };
});
var $ZodObjectJIT = /* @__PURE__ */ $constructor("$ZodObjectJIT", (inst, def) => {
  $ZodObject.init(inst, def);
  const superParse = inst._zod.parse;
  const _normalized = cached(() => normalizeDef(def));
  const memo2 = globalConfig.memoizer;
  const generateFastpass = (shape) => {
    const normalized = _normalized.value;
    const syms = normalized.symbolKeys;
    const doc = new Doc(["payload", "ctx"], { shape, inst, memo: memo2, syms });
    const parseStr = (k) => `shape[${k}]._zod.run({ value: input[${k}], issues: [] }, ctx)`;
    const prefixStr = (id, k) => `
          let ${id}_ab = false;
          for (let i = 0; i < ${id}.issues.length; i++) {
            const iss = ${id}.issues[i];
            iss.path = iss.path ? [${k}, ...iss.path] : [${k}];
            payload.issues.push(iss);
            if (iss.continue !== true) ${id}_ab = true;
          }
          if (${id}_ab && ctx && ctx.abortEarly) {
            payload.value = newResult;
            return payload;
          }`;
    doc.write(`const input = payload.value;`);
    const ids = /* @__PURE__ */ Object.create(null);
    let counter2 = 0;
    for (const key of normalized.allKeys) {
      ids[key] = `key_${counter2++}`;
    }
    doc.write(memo2 ? `const newResult = memo.alloc(inst, payload, {}, ctx);` : `const newResult = {};`);
    for (const key of normalized.allKeys) {
      if (key === "__proto__")
        continue;
      const id = ids[key];
      const k = typeof key === "symbol" ? `syms[${syms.indexOf(key)}]` : esc(key);
      const isPresent = `${k} in input`;
      const schema = shape[key];
      const optin = schema?._zod?.optin;
      const isOptionalIn = optin !== void 0;
      const isOptionalOut = schema?._zod?.optout === "optional";
      doc.write(`const ${id} = ${parseStr(k)};`);
      if (isOptionalIn && isOptionalOut) {
        const assign = optin === "optional" ? `${id}_present` : `${id}.value !== undefined || ${id}_present`;
        doc.write(`
        const ${id}_present = ${isPresent};
        if (!${id}.issues.length || ${id}_present) {
          if (${id}.issues.length) {${prefixStr(id, k)}
          }

          if (${assign}) {
            newResult[${k}] = ${id}.value;
          }
        }

      `);
      } else if (!isOptionalIn) {
        doc.write(`
        const ${id}_present = ${isPresent};
        if (${id}.issues.length) {${prefixStr(id, k)}
        }
        if (!${id}_present && !${id}.issues.length) {
          payload.issues.push({
            code: "invalid_type",
            expected: "nonoptional",
            input: undefined,
            path: [${k}]
          });
          if (ctx && ctx.abortEarly) {
            payload.value = newResult;
            return payload;
          }
        }

        if (${id}_present) {
          newResult[${k}] = ${id}.value;
        }

      `);
      } else {
        doc.write(`
        if (${id}.issues.length) {${prefixStr(id, k)}
        }
      `);
        if (optin === "defaulted") {
          doc.write(`newResult[${k}] = ${id}.value;`);
        } else {
          doc.write(`
        if (${id}.value !== undefined || ${isPresent}) {
          newResult[${k}] = ${id}.value;
        }
      `);
        }
      }
    }
    doc.write(`payload.value = newResult;`);
    doc.write(`return payload;`);
    return doc.compile();
  };
  let fastpass;
  const isObject2 = isObject;
  const jit = !globalConfig.jitless;
  const allowsEval2 = allowsEval;
  const fastEnabled = jit && allowsEval2.value;
  const catchall = def.catchall;
  let value;
  inst._zod.parse = (payload, ctx) => {
    value ?? (value = _normalized.value);
    const input2 = payload.value;
    if (!isObject2(input2)) {
      payload.issues.push({
        expected: "object",
        code: "invalid_type",
        input: input2,
        inst
      });
      return payload;
    }
    if (jit && fastEnabled && ctx?.async === false && ctx.jitless !== true) {
      if (!fastpass)
        fastpass = generateFastpass(def.shape);
      payload = fastpass(payload, ctx);
      if (!catchall)
        return payload;
      return handleCatchall([], input2, payload, ctx, value, inst, ctx?.abortEarly === true);
    }
    return superParse(payload, ctx);
  };
});
function handleUnionResults(results, final, inst, ctx) {
  for (const result of results) {
    if (result.issues.length === 0) {
      final.value = result.value;
      return final;
    }
  }
  const nonaborted = results.filter((r) => !aborted(r));
  if (nonaborted.length === 1) {
    final.value = nonaborted[0].value;
    return nonaborted[0];
  }
  final.issues.push({
    code: "invalid_union",
    input: final.value,
    inst,
    errors: results.map((result) => result.issues.map((iss) => finalizeIssue(iss, ctx, config())))
  });
  return final;
}
var $ZodUnion = /* @__PURE__ */ $constructor("$ZodUnion", (inst, def) => {
  $ZodType.init(inst, def);
  defineLazyInternal(inst, "optin", (zod) => zod.def.options.some((o) => o._zod.optin === "defaulted") ? "defaulted" : zod.def.options.some((o) => o._zod.optin !== void 0) ? "optional" : void 0);
  defineLazyInternal(inst, "optout", (zod) => zod.def.options.some((o) => o._zod.optout === "optional") ? "optional" : void 0);
  defineLazyInternal(inst, "values", (zod) => {
    if (zod.def.options.every((o) => o._zod.values)) {
      return new Set(zod.def.options.flatMap((option) => Array.from(option._zod.values)));
    }
    return void 0;
  });
  defineLazyInternal(inst, "pattern", (zod) => {
    if (zod.def.options.every((o) => o._zod.pattern)) {
      const patterns = zod.def.options.map((o) => o._zod.pattern);
      return new RegExp(`^(${patterns.map((p) => cleanRegex(p.source)).join("|")})$`);
    }
    return void 0;
  });
  const first = def.options.length === 1 ? def.options[0]._zod.run : null;
  inst._zod.parse = (payload, ctx) => {
    if (first) {
      return first(payload, ctx);
    }
    let async = false;
    const results = [];
    for (const option of def.options) {
      const result = option._zod.run({
        value: payload.value,
        issues: []
      }, ctx);
      if (result instanceof Promise) {
        results.push(result);
        async = true;
      } else {
        if (result.issues.length === 0)
          return result;
        results.push(result);
      }
    }
    if (!async)
      return handleUnionResults(results, payload, inst, ctx);
    return Promise.all(results).then((results2) => {
      return handleUnionResults(results2, payload, inst, ctx);
    });
  };
});
function handleExclusiveUnionResults(results, final, inst, ctx) {
  const matches = [];
  for (let i = 0; i < results.length; i++) {
    if (results[i].issues.length === 0)
      matches.push(i);
  }
  if (matches.length === 1) {
    final.value = results[matches[0]].value;
    return final;
  }
  if (matches.length === 0) {
    final.issues.push({
      code: "invalid_union",
      input: final.value,
      inst,
      errors: results.map((result) => result.issues.map((iss) => finalizeIssue(iss, ctx, config())))
    });
  } else {
    final.issues.push({
      code: "invalid_union",
      input: final.value,
      inst,
      errors: [],
      inclusive: false,
      matches
    });
  }
  return final;
}
var $ZodXor = /* @__PURE__ */ $constructor("$ZodXor", (inst, def) => {
  $ZodUnion.init(inst, def);
  def.inclusive = false;
  const first = def.options.length === 1 ? def.options[0]._zod.run : null;
  inst._zod.parse = (payload, ctx) => {
    if (first) {
      return first(payload, ctx);
    }
    let async = false;
    const results = [];
    for (const option of def.options) {
      const result = option._zod.run({
        value: payload.value,
        issues: []
      }, ctx);
      if (result instanceof Promise) {
        results.push(result);
        async = true;
      } else {
        results.push(result);
      }
    }
    if (!async)
      return handleExclusiveUnionResults(results, payload, inst, ctx);
    return Promise.all(results).then((results2) => {
      return handleExclusiveUnionResults(results2, payload, inst, ctx);
    });
  };
});
function getDiscriminatedOption(union2, value) {
  const internals = union2._zod;
  let map2 = internals.bag.optionsMap;
  if (!map2) {
    map2 = discriminatorMap(internals.def);
    internals.bag.optionsMap = map2;
  }
  const option = map2.get(value);
  if (option === null)
    throw new Error(`Ambiguous discriminator value "${String(value)}"`);
  return option;
}
function discriminatorMap(def) {
  const map2 = /* @__PURE__ */ new Map();
  for (const option of def.options) {
    const values = option._zod.propValues?.[def.discriminator];
    if (!values || values.size === 0)
      throw new Error(`Invalid discriminated union option at index "${def.options.indexOf(option)}"`);
    for (const value of values) {
      if (map2.has(value)) {
        if (value !== void 0)
          throw new Error(`Duplicate discriminator value "${String(value)}"`);
        map2.set(value, null);
      } else {
        map2.set(value, option);
      }
    }
  }
  return map2;
}
var $ZodDiscriminatedUnion = /* @__PURE__ */ $constructor("$ZodDiscriminatedUnion", (inst, def) => {
  def.inclusive = false;
  $ZodUnion.init(inst, def);
  const _super = inst._zod.parse;
  defineLazyInternal(inst, "propValues", (zod) => {
    const propValues = {};
    let undefinedCount = 0;
    for (const option of zod.def.options) {
      const pv = option._zod.propValues;
      if (!pv || Object.keys(pv).length === 0)
        throw new Error(`Invalid discriminated union option at index "${zod.def.options.indexOf(option)}"`);
      if (pv[zod.def.discriminator]?.has(void 0))
        undefinedCount++;
      for (const [k, v] of Object.entries(pv)) {
        if (!Object.prototype.hasOwnProperty.call(propValues, k)) {
          assignProp(propValues, k, /* @__PURE__ */ new Set());
        }
        for (const val of v) {
          propValues[k].add(val);
        }
      }
    }
    if (!zod.def.unionFallback && undefinedCount > 1)
      propValues[zod.def.discriminator]?.delete(void 0);
    return propValues;
  });
  def.options.forEach((option, i) => {
    const propShape = rawShape(option._zod.def);
    if (propShape && !Object.prototype.hasOwnProperty.call(propShape, def.discriminator)) {
      throw new Error(`Invalid discriminated union option at index "${i}"`);
    }
  });
  const disc = cached(() => discriminatorMap(def));
  inst._zod.parse = (payload, ctx) => {
    const input2 = payload.value;
    if (!isObject(input2)) {
      payload.issues.push({
        code: "invalid_type",
        expected: "object",
        input: input2,
        inst
      });
      return payload;
    }
    const value = input2?.[def.discriminator];
    const opt = disc.value.get(value);
    if (opt && (value !== void 0 || ctx.direction !== "backward")) {
      return opt._zod.run(payload, ctx);
    }
    if (def.unionFallback || ctx.direction === "backward") {
      return _super(payload, ctx);
    }
    payload.issues.push({
      code: "invalid_union",
      errors: [],
      note: "No matching discriminator",
      discriminator: def.discriminator,
      options: Array.from(disc.value.keys()).filter((value2) => disc.value.get(value2) !== null),
      input: input2,
      path: [def.discriminator],
      inst
    });
    return payload;
  };
});
var $ZodIntersection = /* @__PURE__ */ $constructor("$ZodIntersection", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.parse = (payload, ctx) => {
    const input2 = payload.value;
    const left = def.left._zod.run({ value: input2, issues: [] }, ctx);
    const right = def.right._zod.run({ value: input2, issues: [] }, ctx);
    const async = left instanceof Promise || right instanceof Promise;
    if (async) {
      return Promise.all([left, right]).then(([left2, right2]) => {
        return handleIntersectionResults(payload, left2, right2);
      });
    }
    return handleIntersectionResults(payload, left, right);
  };
});
function mergeValues(a, b) {
  if (a === b) {
    return { valid: true, data: a };
  }
  if (a instanceof Date && b instanceof Date && +a === +b) {
    return { valid: true, data: a };
  }
  if (isPlainObject(a) && isPlainObject(b)) {
    const bKeys = Object.keys(b);
    const sharedKeys = Object.keys(a).filter((key) => bKeys.indexOf(key) !== -1);
    const newObj = { ...a, ...b };
    if (Object.prototype.hasOwnProperty.call(newObj, "__proto__"))
      delete newObj.__proto__;
    for (const key of sharedKeys) {
      if (key === "__proto__")
        continue;
      const sharedValue = mergeValues(a[key], b[key]);
      if (!sharedValue.valid) {
        return {
          valid: false,
          mergeErrorPath: [key, ...sharedValue.mergeErrorPath]
        };
      }
      newObj[key] = sharedValue.data;
    }
    return { valid: true, data: newObj };
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) {
      return { valid: false, mergeErrorPath: [] };
    }
    const newArray = [];
    for (let index = 0; index < a.length; index++) {
      const itemA = a[index];
      const itemB = b[index];
      const sharedValue = mergeValues(itemA, itemB);
      if (!sharedValue.valid) {
        return {
          valid: false,
          mergeErrorPath: [index, ...sharedValue.mergeErrorPath]
        };
      }
      newArray.push(sharedValue.data);
    }
    return { valid: true, data: newArray };
  }
  return { valid: false, mergeErrorPath: [] };
}
function handleIntersectionResults(result, left, right) {
  const unrecKeys = /* @__PURE__ */ new Map();
  let unrecIssue;
  const keyIssues = /* @__PURE__ */ new Map();
  const collect = (iss, side) => {
    let keys;
    if (iss.code === "unrecognized_keys" && !iss.path?.length) {
      unrecIssue ?? (unrecIssue = iss);
      keys = iss.keys;
    } else if (iss.code === "invalid_key" && iss.origin === "record" && iss.path?.length === 1) {
      const k = String(iss.path[0]);
      if (!keyIssues.has(k))
        keyIssues.set(k, iss);
      keys = [k];
    } else {
      return false;
    }
    for (const k of keys) {
      if (!unrecKeys.has(k))
        unrecKeys.set(k, {});
      unrecKeys.get(k)[side] = true;
    }
    return true;
  };
  for (const iss of left.issues) {
    if (!collect(iss, "l"))
      result.issues.push(iss);
  }
  for (const iss of right.issues) {
    if (!collect(iss, "r"))
      result.issues.push(iss);
  }
  const bothKeys = [...unrecKeys].filter(([, f]) => f.l && f.r).map(([k]) => k);
  if (bothKeys.length) {
    const aggregated = unrecIssue ? bothKeys.filter((k) => unrecIssue.keys.includes(k)) : [];
    if (aggregated.length)
      result.issues.push({ ...unrecIssue, keys: aggregated });
    for (const k of bothKeys) {
      if (!aggregated.includes(k) && keyIssues.has(k))
        result.issues.push(keyIssues.get(k));
    }
  }
  const merged = mergeValues(left.value, right.value);
  if (!merged.valid) {
    if (aborted(result))
      return result;
    throw new Error(`Unmergable intersection. Error path: ${JSON.stringify(merged.mergeErrorPath)}`);
  }
  result.value = merged.data;
  return result;
}
var $ZodTuple = /* @__PURE__ */ $constructor("$ZodTuple", (inst, def) => {
  $ZodType.init(inst, def);
  const items = def.items;
  const memo2 = globalConfig.memoizer;
  memo2?.attach(inst);
  inst._zod.parse = (payload, ctx) => {
    const input2 = payload.value;
    if (!Array.isArray(input2)) {
      payload.issues.push({
        input: input2,
        inst,
        expected: "tuple",
        code: "invalid_type"
      });
      return payload;
    }
    payload.value = memo2 ? memo2.alloc(inst, payload, [], ctx) : [];
    const proms = [];
    const optinStart = getTupleOptStart(items, "optin");
    const optoutStart = getTupleOptStart(items, "optout");
    if (!def.rest) {
      if (input2.length < optinStart) {
        payload.issues.push({
          code: "too_small",
          minimum: optinStart,
          inclusive: true,
          input: input2,
          inst,
          origin: "array"
        });
        return payload;
      }
      if (input2.length > items.length) {
        payload.issues.push({
          code: "too_big",
          maximum: items.length,
          inclusive: true,
          input: input2,
          inst,
          origin: "array"
        });
      }
    }
    const itemResults = new Array(items.length);
    const abortEarly = def.rest ? ctx?.abortEarly : void 0;
    let itemAborted = false;
    for (let i = 0; i < items.length; i++) {
      const r = items[i]._zod.run({ value: input2[i], issues: [] }, ctx);
      if (r instanceof Promise) {
        proms.push(r.then((rr) => {
          itemResults[i] = rr;
        }));
      } else {
        itemResults[i] = r;
        if (abortEarly && !itemAborted && r.issues.length)
          itemAborted = aborted(r);
      }
    }
    if (def.rest && !itemAborted) {
      let i = items.length - 1;
      const rest = input2.slice(items.length);
      let seen = payload.issues.length;
      for (const el of rest) {
        if (abortEarly && payload.issues.length !== seen) {
          if (aborted(payload, seen))
            break;
          seen = payload.issues.length;
        }
        i++;
        const result = def.rest._zod.run({ value: el, issues: [] }, ctx);
        if (result instanceof Promise) {
          proms.push(result.then((r) => handleTupleResult(r, payload, i)));
        } else {
          handleTupleResult(result, payload, i);
        }
      }
    }
    if (proms.length) {
      return Promise.all(proms).then(() => handleTupleResults(itemResults, payload, items, input2, optoutStart));
    }
    return handleTupleResults(itemResults, payload, items, input2, optoutStart);
  };
});
function getTupleOptStart(items, key) {
  for (let i = items.length - 1; i >= 0; i--) {
    const omittable = key === "optin" ? items[i]._zod.optin !== void 0 : items[i]._zod.optout === "optional";
    if (!omittable)
      return i + 1;
  }
  return 0;
}
function handleTupleResult(result, final, index) {
  if (result.issues.length) {
    final.issues.push(...prefixIssues(index, result.issues));
  }
  final.value[index] = result.value;
}
function handleTupleResults(itemResults, final, items, input2, optoutStart) {
  for (let i = 0; i < items.length; i++) {
    const r = itemResults[i];
    const isPresent = i < input2.length;
    if (!isPresent && i >= optoutStart && items[i]._zod.optin === "optional") {
      final.value.length = i;
      break;
    }
    if (r.issues.length) {
      if (!isPresent && i >= optoutStart) {
        final.value.length = i;
        break;
      }
      final.issues.push(...prefixIssues(i, r.issues));
    }
    final.value[i] = r.value;
  }
  for (let i = final.value.length - 1; i >= input2.length; i--) {
    if (items[i]._zod.optout === "optional" && final.value[i] === void 0) {
      final.value.length = i;
    } else {
      break;
    }
  }
  return final;
}
var $ZodRecord = /* @__PURE__ */ $constructor("$ZodRecord", (inst, def) => {
  $ZodType.init(inst, def);
  const memo2 = globalConfig.memoizer;
  memo2?.attach(inst);
  inst._zod.parse = (payload, ctx) => {
    const input2 = payload.value;
    if (!isPlainObject(input2)) {
      payload.issues.push({
        expected: "record",
        code: "invalid_type",
        input: input2,
        inst
      });
      return payload;
    }
    const proms = [];
    const values = def.keyType._zod.values;
    if (values && !def.partial) {
      payload.value = memo2 ? memo2.alloc(inst, payload, {}, ctx) : {};
      const recordKeys = /* @__PURE__ */ new Set();
      for (const key of values) {
        if (typeof key === "string" || typeof key === "number" || typeof key === "symbol") {
          recordKeys.add(typeof key === "number" ? key.toString() : key);
          if (key === "__proto__")
            continue;
          const keyResult = def.keyType._zod.run({ value: key, issues: [] }, ctx);
          if (keyResult instanceof Promise) {
            throw new Error("Async schemas not supported in object keys currently");
          }
          if (keyResult.issues.length) {
            payload.issues.push({
              code: "invalid_key",
              origin: "record",
              issues: keyResult.issues.map((iss) => finalizeIssue(iss, ctx, config())),
              input: key,
              path: [key],
              inst
            });
            continue;
          }
          const outKey = keyResult.value;
          if (outKey === "__proto__")
            continue;
          const result = def.valueType._zod.run({ value: input2[key], issues: [] }, ctx);
          if (result instanceof Promise) {
            proms.push(result.then((result2) => {
              if (result2.issues.length) {
                payload.issues.push(...prefixIssues(key, result2.issues));
              }
              payload.value[outKey] = result2.value;
            }));
          } else {
            if (result.issues.length) {
              payload.issues.push(...prefixIssues(key, result.issues));
            }
            payload.value[outKey] = result.value;
          }
        }
      }
      let unrecognized;
      for (const key in input2) {
        if (!recordKeys.has(key)) {
          if (def.mode === "loose") {
            if (key === "__proto__")
              continue;
            payload.value[key] = input2[key];
          } else {
            unrecognized = unrecognized ?? [];
            unrecognized.push(key);
          }
        }
      }
      if (unrecognized && unrecognized.length > 0) {
        payload.issues.push({
          code: "unrecognized_keys",
          input: input2,
          inst,
          keys: unrecognized,
          continue: true
        });
      }
    } else {
      payload.value = memo2 ? memo2.alloc(inst, payload, {}, ctx) : {};
      let unrecognized;
      for (const key of Reflect.ownKeys(input2)) {
        if (key === "__proto__")
          continue;
        if (!Object.prototype.propertyIsEnumerable.call(input2, key))
          continue;
        let keyResult = def.keyType._zod.run({ value: key, issues: [] }, ctx);
        if (keyResult instanceof Promise) {
          throw new Error("Async schemas not supported in object keys currently");
        }
        const checkNumericKey = typeof key === "string" && number.test(key) && keyResult.issues.length;
        if (checkNumericKey) {
          const retryResult = def.keyType._zod.run({ value: Number(key), issues: [] }, ctx);
          if (retryResult instanceof Promise) {
            throw new Error("Async schemas not supported in object keys currently");
          }
          if (retryResult.issues.length === 0) {
            keyResult = retryResult;
          }
        }
        if (keyResult.issues.length) {
          if (def.mode === "loose") {
            payload.value[key] = input2[key];
          } else if (values) {
            unrecognized = unrecognized ?? [];
            unrecognized.push(key);
          } else {
            payload.issues.push({
              code: "invalid_key",
              origin: "record",
              issues: keyResult.issues.map((iss) => finalizeIssue(iss, ctx, config())),
              input: key,
              path: [key],
              inst
            });
          }
          continue;
        }
        const outKey = keyResult.value;
        if (outKey === "__proto__")
          continue;
        const result = def.valueType._zod.run({ value: input2[key], issues: [] }, ctx);
        if (result instanceof Promise) {
          proms.push(result.then((result2) => {
            if (result2.issues.length) {
              payload.issues.push(...prefixIssues(key, result2.issues));
            }
            payload.value[outKey] = result2.value;
          }));
        } else {
          if (result.issues.length) {
            payload.issues.push(...prefixIssues(key, result.issues));
          }
          payload.value[outKey] = result.value;
        }
      }
      if (unrecognized && unrecognized.length > 0) {
        payload.issues.push({
          code: "unrecognized_keys",
          input: input2,
          inst,
          keys: unrecognized,
          continue: true
        });
      }
    }
    if (proms.length) {
      return Promise.all(proms).then(() => payload);
    }
    return payload;
  };
});
var $ZodMap = /* @__PURE__ */ $constructor("$ZodMap", (inst, def) => {
  $ZodType.init(inst, def);
  const memo2 = globalConfig.memoizer;
  memo2?.attach(inst);
  inst._zod.parse = (payload, ctx) => {
    const input2 = payload.value;
    if (!(input2 instanceof Map)) {
      payload.issues.push({
        expected: "map",
        code: "invalid_type",
        input: input2,
        inst
      });
      return payload;
    }
    const proms = [];
    payload.value = memo2 ? memo2.alloc(inst, payload, /* @__PURE__ */ new Map(), ctx) : /* @__PURE__ */ new Map();
    const abortEarly = ctx?.abortEarly;
    let seen = payload.issues.length;
    for (const [key, value] of input2) {
      if (abortEarly && payload.issues.length !== seen) {
        if (aborted(payload, seen))
          break;
        seen = payload.issues.length;
      }
      const keyResult = def.keyType._zod.run({ value: key, issues: [] }, ctx);
      const valueResult = def.valueType._zod.run({ value, issues: [] }, ctx);
      if (keyResult instanceof Promise || valueResult instanceof Promise) {
        proms.push(Promise.all([keyResult, valueResult]).then(([keyResult2, valueResult2]) => {
          handleMapResult(keyResult2, valueResult2, payload, key, input2, inst, ctx);
        }));
      } else {
        handleMapResult(keyResult, valueResult, payload, key, input2, inst, ctx);
      }
    }
    if (proms.length)
      return Promise.all(proms).then(() => payload);
    return payload;
  };
  capSize(inst, mapSize);
});
function handleMapResult(keyResult, valueResult, final, key, input2, inst, ctx) {
  if (keyResult.issues.length) {
    if (propertyKeyTypes.has(typeof key)) {
      final.issues.push(...prefixIssues(key, keyResult.issues));
    } else {
      final.issues.push({
        code: "invalid_key",
        origin: "map",
        input: input2,
        inst,
        issues: keyResult.issues.map((iss) => finalizeIssue(iss, ctx, config()))
      });
    }
  }
  if (valueResult.issues.length) {
    if (propertyKeyTypes.has(typeof key)) {
      final.issues.push(...prefixIssues(key, valueResult.issues));
    } else {
      final.issues.push({
        origin: "map",
        code: "invalid_element",
        input: input2,
        inst,
        key,
        issues: valueResult.issues.map((iss) => finalizeIssue(iss, ctx, config()))
      });
    }
  }
  final.value.set(keyResult.value, valueResult.value);
}
var $ZodSet = /* @__PURE__ */ $constructor("$ZodSet", (inst, def) => {
  $ZodType.init(inst, def);
  const memo2 = globalConfig.memoizer;
  memo2?.attach(inst);
  inst._zod.parse = (payload, ctx) => {
    const input2 = payload.value;
    if (!(input2 instanceof Set)) {
      payload.issues.push({
        input: input2,
        inst,
        expected: "set",
        code: "invalid_type"
      });
      return payload;
    }
    const proms = [];
    payload.value = memo2 ? memo2.alloc(inst, payload, /* @__PURE__ */ new Set(), ctx) : /* @__PURE__ */ new Set();
    const abortEarly = ctx?.abortEarly;
    let seen = payload.issues.length;
    for (const item of input2) {
      if (abortEarly && payload.issues.length !== seen) {
        if (aborted(payload, seen))
          break;
        seen = payload.issues.length;
      }
      const result = def.valueType._zod.run({ value: item, issues: [] }, ctx);
      if (result instanceof Promise) {
        proms.push(result.then((result2) => handleSetResult(result2, payload)));
      } else
        handleSetResult(result, payload);
    }
    if (proms.length)
      return Promise.all(proms).then(() => payload);
    return payload;
  };
  capSize(inst, setSize);
});
function handleSetResult(result, final) {
  if (result.issues.length) {
    final.issues.push(...result.issues);
  }
  final.value.add(result.value);
}
var $ZodEnum = /* @__PURE__ */ $constructor("$ZodEnum", (inst, def) => {
  $ZodType.init(inst, def);
  const values = getEnumValues(def.entries);
  const valuesSet = new Set(values);
  inst._zod.values = valuesSet;
  defineLazyInternal(inst, "pattern", (zod) => {
    const patternValues = getEnumValues(zod.def.entries).filter((k) => propertyKeyTypes.has(typeof k));
    return new RegExp(patternValues.length ? `^(${patternValues.map((o) => escapeRegex(o.toString())).join("|")})$` : "^[^\\s\\S]$");
  });
  inst._zod.parse = (payload, _ctx) => {
    const input2 = payload.value;
    if (valuesSet.has(input2)) {
      return payload;
    }
    payload.issues.push({
      code: "invalid_value",
      values,
      input: input2,
      inst
    });
    return payload;
  };
});
var $ZodLiteral = /* @__PURE__ */ $constructor("$ZodLiteral", (inst, def) => {
  $ZodType.init(inst, def);
  const values = new Set(def.values);
  inst._zod.values = values;
  defineLazyInternal(inst, "pattern", (zod) => {
    const vals = zod.def.values;
    return new RegExp(vals.length ? `^(${vals.map((o) => typeof o === "string" ? escapeRegex(o) : o ? escapeRegex(o.toString()) : String(o)).join("|")})$` : "^[^\\s\\S]$");
  });
  inst._zod.parse = (payload, _ctx) => {
    const input2 = payload.value;
    if (values.has(input2)) {
      return payload;
    }
    payload.issues.push({
      code: "invalid_value",
      values: def.values,
      input: input2,
      inst
    });
    return payload;
  };
});
var $ZodFile = /* @__PURE__ */ $constructor("$ZodFile", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.parse = (payload, _ctx) => {
    const input2 = payload.value;
    if (input2 instanceof File)
      return payload;
    payload.issues.push({
      expected: "file",
      code: "invalid_type",
      input: input2,
      inst
    });
    return payload;
  };
});
var $ZodTransform = /* @__PURE__ */ $constructor("$ZodTransform", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.optin = "optional";
  globalConfig.memoizer?.guard(inst);
  inst._zod.parse = (payload, ctx) => {
    if (ctx.direction === "backward") {
      throw new $ZodEncodeError(inst.constructor.name);
    }
    const _out = def.transform(payload.value, payload);
    if (ctx.async) {
      const output2 = _out instanceof Promise ? _out : Promise.resolve(_out);
      return output2.then((output3) => {
        payload.value = output3;
        return payload;
      });
    }
    if (_out instanceof Promise) {
      throw new $ZodAsyncError();
    }
    payload.value = _out;
    return payload;
  };
});
function handleOptionalResult(payload, result) {
  payload.value = result.issues.length ? void 0 : result.value;
  return payload;
}
var $ZodOptional = /* @__PURE__ */ $constructor("$ZodOptional", (inst, def) => {
  $ZodType.init(inst, def);
  defineLazyInternal(inst, "optin", (zod) => zod.def.innerType._zod.optin === "defaulted" ? "defaulted" : "optional");
  inst._zod.optout = "optional";
  defineLazyInternal(inst, "values", (zod) => {
    const values = zod.def.innerType._zod.values;
    return values ? /* @__PURE__ */ new Set([...values, void 0]) : void 0;
  });
  defineLazyInternal(inst, "pattern", (zod) => {
    const pattern = zod.def.innerType._zod.pattern;
    return pattern ? new RegExp(`^(${cleanRegex(pattern.source)})?$`) : void 0;
  });
  inst._zod.parse = (payload, ctx) => {
    if (payload.value === void 0) {
      if (def.innerType._zod.optin !== "defaulted")
        return payload;
      const result = def.innerType._zod.run({ value: payload.value, issues: [] }, ctx);
      if (result instanceof Promise)
        return result.then((result2) => handleOptionalResult(payload, result2));
      return handleOptionalResult(payload, result);
    }
    return def.innerType._zod.run(payload, ctx);
  };
});
var $ZodExactOptional = /* @__PURE__ */ $constructor("$ZodExactOptional", (inst, def) => {
  $ZodOptional.init(inst, def);
  defineLazyInternal(inst, "values", (zod) => zod.def.innerType._zod.values);
  defineLazyInternal(inst, "pattern", (zod) => zod.def.innerType._zod.pattern);
  inst._zod.parse = (payload, ctx) => {
    return def.innerType._zod.run(payload, ctx);
  };
});
var $ZodNullable = /* @__PURE__ */ $constructor("$ZodNullable", (inst, def) => {
  $ZodType.init(inst, def);
  defineLazyInternal(inst, "optin", (zod) => zod.def.innerType._zod.optin);
  defineLazyInternal(inst, "optout", (zod) => zod.def.innerType._zod.optout);
  defineLazyInternal(inst, "pattern", (zod) => {
    const pattern = zod.def.innerType._zod.pattern;
    return pattern ? new RegExp(`^(${cleanRegex(pattern.source)}|null)$`) : void 0;
  });
  defineLazyInternal(inst, "values", (zod) => {
    return zod.def.innerType._zod.values ? /* @__PURE__ */ new Set([...zod.def.innerType._zod.values, null]) : void 0;
  });
  inst._zod.parse = (payload, ctx) => {
    if (payload.value === null)
      return payload;
    return def.innerType._zod.run(payload, ctx);
  };
});
var $ZodDefault = /* @__PURE__ */ $constructor("$ZodDefault", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.optin = "defaulted";
  defineLazyInternal(inst, "values", (zod) => zod.def.innerType._zod.values);
  inst._zod.parse = (payload, ctx) => {
    if (ctx.direction === "backward") {
      return def.innerType._zod.run(payload, ctx);
    }
    if (payload.value === void 0) {
      payload.value = def.defaultValue;
      return payload;
    }
    const result = def.innerType._zod.run(payload, ctx);
    if (result instanceof Promise) {
      return result.then((result2) => handleDefaultResult(result2, def));
    }
    return handleDefaultResult(result, def);
  };
});
function handleDefaultResult(payload, def) {
  if (payload.value === void 0) {
    payload.value = def.defaultValue;
  }
  return payload;
}
var $ZodPrefault = /* @__PURE__ */ $constructor("$ZodPrefault", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.optin = "defaulted";
  defineLazyInternal(inst, "values", (zod) => zod.def.innerType._zod.values);
  inst._zod.parse = (payload, ctx) => {
    if (ctx.direction === "backward") {
      return def.innerType._zod.run(payload, ctx);
    }
    if (payload.value === void 0) {
      payload.value = def.defaultValue;
    }
    return def.innerType._zod.run(payload, ctx);
  };
});
var $ZodNonOptional = /* @__PURE__ */ $constructor("$ZodNonOptional", (inst, def) => {
  $ZodType.init(inst, def);
  defineLazyInternal(inst, "values", (zod) => {
    const v = zod.def.innerType._zod.values;
    return v ? new Set([...v].filter((x) => x !== void 0)) : void 0;
  });
  inst._zod.parse = (payload, ctx) => {
    const result = def.innerType._zod.run(payload, ctx);
    if (result instanceof Promise) {
      return result.then((result2) => handleNonOptionalResult(result2, inst));
    }
    return handleNonOptionalResult(result, inst);
  };
});
function handleNonOptionalResult(payload, inst) {
  if (!payload.issues.length && payload.value === void 0) {
    payload.issues.push({
      code: "invalid_type",
      expected: "nonoptional",
      input: payload.value,
      inst
    });
  }
  return payload;
}
var $ZodSuccess = /* @__PURE__ */ $constructor("$ZodSuccess", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.parse = (payload, ctx) => {
    if (ctx.direction === "backward") {
      throw new $ZodEncodeError("ZodSuccess");
    }
    const result = def.innerType._zod.run(payload, ctx);
    if (result instanceof Promise) {
      return result.then((result2) => {
        payload.value = result2.issues.length === 0;
        return payload;
      });
    }
    payload.value = result.issues.length === 0;
    return payload;
  };
});
function handleCatchResult(payload, result, def, ctx) {
  if (!result.issues.length) {
    payload.value = result.value;
    if (result.memo)
      payload.memo = true;
    return payload;
  }
  payload.value = def.catchValue({
    ...result,
    value: payload.value,
    error: {
      issues: result.issues.map((iss) => finalizeIssue(iss, ctx, config()))
    },
    input: payload.value
  });
  return payload;
}
var $ZodCatch = /* @__PURE__ */ $constructor("$ZodCatch", (inst, def) => {
  $ZodType.init(inst, def);
  defineLazyInternal(inst, "optin", (zod) => zod.def.innerType._zod.optin === "defaulted" ? "defaulted" : "optional");
  defineLazyInternal(inst, "optout", (zod) => zod.def.innerType._zod.optout);
  defineLazyInternal(inst, "values", (zod) => zod.def.innerType._zod.values);
  inst._zod.parse = (payload, ctx) => {
    if (ctx.direction === "backward") {
      return def.innerType._zod.run(payload, ctx);
    }
    const result = def.innerType._zod.run({ value: payload.value, issues: [] }, ctx);
    if (result instanceof Promise) {
      return result.then((result2) => handleCatchResult(payload, result2, def, ctx));
    }
    return handleCatchResult(payload, result, def, ctx);
  };
});
var $ZodNaN = /* @__PURE__ */ $constructor("$ZodNaN", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.parse = (payload, _ctx) => {
    if (typeof payload.value !== "number" || !Number.isNaN(payload.value)) {
      payload.issues.push({
        input: payload.value,
        inst,
        expected: "nan",
        code: "invalid_type"
      });
      return payload;
    }
    return payload;
  };
});
var $ZodPipe = /* @__PURE__ */ $constructor("$ZodPipe", (inst, def) => {
  $ZodType.init(inst, def);
  defineLazyInternal(inst, "values", (zod) => zod.def.in._zod.values);
  defineLazyInternal(inst, "optin", (zod) => zod.def.in._zod.optin);
  defineLazyInternal(inst, "optout", (zod) => zod.def.out._zod.optout);
  defineLazyInternal(inst, "propValues", (zod) => zod.def.in._zod.propValues);
  inst._zod.parse = (payload, ctx) => {
    if (ctx.direction === "backward") {
      const right = def.out._zod.run(payload, ctx);
      if (right instanceof Promise) {
        return right.then((right2) => handlePipeResult(right2, def.in, ctx));
      }
      return handlePipeResult(right, def.in, ctx);
    }
    const left = def.in._zod.run(payload, ctx);
    if (left instanceof Promise) {
      return left.then((left2) => handlePipeResult(left2, def.out, ctx));
    }
    return handlePipeResult(left, def.out, ctx);
  };
});
function handlePipeResult(left, next, ctx) {
  if (left.issues.some((iss) => iss.code !== "unrecognized_keys")) {
    left.aborted = true;
    return left;
  }
  return next._zod.run({ value: left.value, issues: left.issues }, ctx);
}
var $ZodCodec = /* @__PURE__ */ $constructor("$ZodCodec", (inst, def) => {
  $ZodType.init(inst, def);
  defineLazyInternal(inst, "values", (zod) => zod.def.in._zod.values);
  defineLazyInternal(inst, "optin", (zod) => zod.def.in._zod.optin);
  defineLazyInternal(inst, "optout", (zod) => zod.def.out._zod.optout);
  defineLazyInternal(inst, "propValues", (zod) => zod.def.in._zod.propValues);
  inst._zod.parse = (payload, ctx) => {
    const direction = ctx.direction || "forward";
    if (direction === "forward") {
      const left = def.in._zod.run(payload, ctx);
      if (left instanceof Promise) {
        return left.then((left2) => handleCodecAResult(left2, def, ctx));
      }
      return handleCodecAResult(left, def, ctx);
    } else {
      const right = def.out._zod.run(payload, ctx);
      if (right instanceof Promise) {
        return right.then((right2) => handleCodecAResult(right2, def, ctx));
      }
      return handleCodecAResult(right, def, ctx);
    }
  };
});
function handleCodecAResult(result, def, ctx) {
  if (result.issues.length) {
    result.aborted = true;
    return result;
  }
  const direction = ctx.direction || "forward";
  if (direction === "forward") {
    const transformed = def.transform(result.value, result);
    if (transformed instanceof Promise) {
      return transformed.then((value) => handleCodecTxResult(result, value, def.out, ctx));
    }
    return handleCodecTxResult(result, transformed, def.out, ctx);
  } else {
    const transformed = def.reverseTransform(result.value, result);
    if (transformed instanceof Promise) {
      return transformed.then((value) => handleCodecTxResult(result, value, def.in, ctx));
    }
    return handleCodecTxResult(result, transformed, def.in, ctx);
  }
}
function handleCodecTxResult(left, value, nextSchema, ctx) {
  if (left.issues.length) {
    left.aborted = true;
    return left;
  }
  return nextSchema._zod.run({ value, issues: left.issues }, ctx);
}
var $ZodPreprocess = /* @__PURE__ */ $constructor("$ZodPreprocess", (inst, def) => {
  $ZodPipe.init(inst, def);
});
var $ZodReadonly = /* @__PURE__ */ $constructor("$ZodReadonly", (inst, def) => {
  $ZodType.init(inst, def);
  defineLazyInternal(inst, "propValues", (zod) => zod.def.innerType._zod.propValues);
  defineLazyInternal(inst, "values", (zod) => zod.def.innerType._zod.values);
  defineLazyInternal(inst, "optin", (zod) => zod.def.innerType?._zod?.optin);
  defineLazyInternal(inst, "optout", (zod) => zod.def.innerType?._zod?.optout);
  inst._zod.parse = (payload, ctx) => {
    if (ctx.direction === "backward") {
      return def.innerType._zod.run(payload, ctx);
    }
    const result = def.innerType._zod.run(payload, ctx);
    if (result instanceof Promise) {
      return result.then(handleReadonlyResult);
    }
    return handleReadonlyResult(result);
  };
});
function handleReadonlyResult(payload) {
  if (!payload.memo)
    payload.value = Object.freeze(payload.value);
  return payload;
}
function leafPattern(schema) {
  const def = schema._zod.def;
  let pattern = def.pattern;
  let isInt = !!def.format?.includes("int");
  let minimum;
  let maximum;
  for (const ch of def.checks ?? []) {
    const d = ch._zod.def;
    if (d.pattern)
      pattern = d.pattern;
    isInt || (isInt = !!d.format?.includes("int"));
    const lo = d.minimum ?? d.length;
    const hi = d.maximum ?? d.length;
    if (lo !== void 0 && (minimum === void 0 || lo > minimum))
      minimum = lo;
    if (hi !== void 0 && (maximum === void 0 || hi < maximum))
      maximum = hi;
  }
  if (pattern)
    return pattern.source;
  if (minimum !== void 0 && maximum !== void 0 && minimum > maximum)
    return "(?!)";
  if (minimum !== void 0 || maximum !== void 0)
    return string({ minimum, maximum }).source;
  const own2 = schema._zod.pattern;
  return (isInt && own2 === number ? integer : own2)?.source;
}
function partPattern(schema) {
  const def = schema._zod.def;
  const own2 = schema._zod.pattern?.source;
  const inner = def.innerType ?? schema._zod.innerType;
  if (inner) {
    const before = inner._zod.pattern?.source;
    const after = partPattern(inner);
    if (own2 && before && after && after !== before) {
      return own2.replace(cleanRegex(before), () => cleanRegex(after));
    }
    return own2;
  }
  if (def.options) {
    const sources = def.options.map(partPattern);
    if (sources.every(Boolean))
      return `^(${sources.map((s) => cleanRegex(s)).join("|")})$`;
  }
  return leafPattern(schema);
}
var $ZodTemplateLiteral = /* @__PURE__ */ $constructor("$ZodTemplateLiteral", (inst, def) => {
  $ZodType.init(inst, def);
  const regexParts = [];
  for (const part of def.parts) {
    if (typeof part === "object" && part !== null) {
      const source = partPattern(part);
      if (!source) {
        throw new Error(`Invalid template literal part, no pattern found: ${[...part._zod.traits].shift()}`);
      }
      regexParts.push(cleanRegex(source));
    } else if (part === null || primitiveTypes.has(typeof part)) {
      regexParts.push(escapeRegex(`${part}`));
    } else {
      throw new Error(`Invalid template literal part: ${part}`);
    }
  }
  inst._zod.pattern = new RegExp(`^${regexParts.join("")}$`);
  inst._zod.parse = (payload, _ctx) => {
    if (typeof payload.value !== "string") {
      payload.issues.push({
        input: payload.value,
        inst,
        expected: "string",
        code: "invalid_type"
      });
      return payload;
    }
    inst._zod.pattern.lastIndex = 0;
    if (!inst._zod.pattern.test(payload.value)) {
      payload.issues.push({
        input: payload.value,
        inst,
        code: "invalid_format",
        format: def.format ?? "template_literal",
        pattern: inst._zod.pattern.source
      });
      return payload;
    }
    return payload;
  };
});
var $ZodFunction = /* @__PURE__ */ $constructor("$ZodFunction", (inst, def) => {
  $ZodType.init(inst, def);
  Object.defineProperty(inst, "_def", { value: def });
  inst._zod.def = def;
  inst.implement = (func) => {
    if (typeof func !== "function") {
      throw new Error("implement() must be called with a function");
    }
    return Object.defineProperty(function(...args) {
      const parsedArgs = inst._def.input ? parse(inst._def.input, args) : args;
      const result = Reflect.apply(func, this, parsedArgs);
      if (inst._def.output) {
        return parse(inst._def.output, result);
      }
      return result;
    }, "_zod", { value: inst._zod, enumerable: false });
  };
  inst.implementAsync = (func) => {
    if (typeof func !== "function") {
      throw new Error("implementAsync() must be called with a function");
    }
    return Object.defineProperty(async function(...args) {
      const parsedArgs = inst._def.input ? await parseAsync(inst._def.input, args) : args;
      const result = await Reflect.apply(func, this, parsedArgs);
      if (inst._def.output) {
        return await parseAsync(inst._def.output, result);
      }
      return result;
    }, "_zod", { value: inst._zod, enumerable: false });
  };
  inst._zod.parse = (payload, _ctx) => {
    if (typeof payload.value !== "function") {
      payload.issues.push({
        code: "invalid_type",
        expected: "function",
        input: payload.value,
        inst
      });
      return payload;
    }
    const hasPromiseOutput = inst._def.output && inst._def.output._zod.def.type === "promise";
    if (hasPromiseOutput) {
      payload.value = inst.implementAsync(payload.value);
    } else {
      payload.value = inst.implement(payload.value);
    }
    return payload;
  };
  inst.input = (...args) => {
    const F = inst.constructor;
    if (Array.isArray(args[0])) {
      return new F({
        type: "function",
        input: new $ZodTuple({
          type: "tuple",
          items: args[0],
          rest: args[1]
        }),
        output: inst._def.output
      });
    }
    return new F({
      type: "function",
      input: args[0],
      output: inst._def.output
    });
  };
  inst.output = (output2) => {
    const F = inst.constructor;
    return new F({
      type: "function",
      input: inst._def.input,
      output: output2
    });
  };
  return inst;
});
var $ZodPromise = /* @__PURE__ */ $constructor("$ZodPromise", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.parse = (payload, ctx) => {
    return Promise.resolve(payload.value).then((inner) => def.innerType._zod.run({ value: inner, issues: [] }, ctx));
  };
});
var $ZodLazy = /* @__PURE__ */ $constructor("$ZodLazy", (inst, def) => {
  $ZodType.init(inst, def);
  defineLazy(inst._zod, "innerType", () => {
    const d = def;
    if (!d._cachedInner)
      d._cachedInner = def.getter();
    return d._cachedInner;
  });
  defineLazyInternal(inst, "pattern", (zod) => zod.innerType?._zod?.pattern);
  defineLazyInternal(inst, "propValues", (zod) => zod.innerType?._zod?.propValues);
  defineLazyInternal(inst, "optin", (zod) => zod.innerType?._zod?.optin ?? void 0);
  defineLazyInternal(inst, "optout", (zod) => zod.innerType?._zod?.optout ?? void 0);
  inst._zod.parse = (payload, ctx) => {
    const inner = inst._zod.innerType;
    return inner._zod.run(payload, ctx);
  };
});
var $ZodCustom = /* @__PURE__ */ $constructor("$ZodCustom", (inst, def) => {
  $ZodCheck.init(inst, def);
  $ZodType.init(inst, def);
  inst._zod.parse = (payload, _) => {
    return payload;
  };
  inst._zod.check = (payload) => {
    const input2 = payload.value;
    const r = def.fn(input2);
    if (r instanceof Promise) {
      return r.then((r2) => handleRefineResult(r2, payload, input2, inst));
    }
    handleRefineResult(r, payload, input2, inst);
    return;
  };
});
function handleRefineResult(result, payload, input2, inst) {
  if (!result) {
    const _iss = {
      code: "custom",
      input: input2,
      inst,
      // incorporates params.error into issue reporting
      path: [...inst._zod.def.path ?? []],
      // incorporates params.error into issue reporting
      continue: !inst._zod.def.abort
      // params: inst._zod.def.params,
    };
    if (inst._zod.def.params)
      _iss.params = inst._zod.def.params;
    payload.issues.push(issue(_iss));
  }
}

// tools/compiler/node_modules/zod/v4/core/memoizer.js
var $ZodCyclicError = class extends Error {
  constructor() {
    super(`Cannot parse a reference cycle that closes through a transform`);
    this.name = "ZodCyclicError";
  }
};
var STATE = "~memo";
var NO_ISSUES = [];
function isRef(value) {
  return value !== null && typeof value === "object";
}
function cloneIssues(issues) {
  return issues.map((iss) => iss.path ? { ...iss, path: iss.path.slice() } : { ...iss });
}
var recursive = /* @__PURE__ */ new WeakMap();
var NONE = 0;
var ASSUMED = 1;
var PROVEN = 2;
function isRecursive(inst, stack, resolve) {
  const cached2 = recursive.get(inst);
  if (cached2 !== void 0)
    return cached2 ? PROVEN : NONE;
  if (stack.has(inst))
    return PROVEN;
  stack.add(inst);
  let result = NONE;
  const check2 = (child) => {
    if (result !== PROVEN && child?._zod) {
      const answer = isRecursive(child, stack, resolve);
      if (answer > result)
        result = answer;
    }
  };
  const shape = (sh, spread) => {
    let answer = NONE;
    for (const key of Reflect.ownKeys(sh)) {
      const desc = Object.getOwnPropertyDescriptor(sh, key);
      if (spread && !desc.enumerable)
        continue;
      const child = desc.get ? ASSUMED : desc.value?._zod ? isRecursive(desc.value, stack, resolve) : NONE;
      if (child > answer)
        answer = child;
    }
    return answer;
  };
  const merge2 = (answer) => {
    if (answer > result)
      result = answer;
  };
  const def = inst._zod.def;
  const kind = def.type;
  switch (kind) {
    case "object": {
      const raw = rawShape(def);
      merge2(raw ? shape(raw, true) : ASSUMED);
      check2(def.catchall);
      break;
    }
    case "array":
      check2(def.element);
      break;
    case "tuple":
      for (const el of def.items)
        check2(el);
      check2(def.rest);
      break;
    case "record":
    case "map":
      check2(def.keyType);
      check2(def.valueType);
      break;
    case "set":
      check2(def.valueType);
      break;
    case "union":
      for (const el of def.options)
        check2(el);
      break;
    case "intersection":
      check2(def.left);
      check2(def.right);
      break;
    case "optional":
    case "nullable":
    case "default":
    case "prefault":
    case "catch":
    case "readonly":
    case "nonoptional":
    case "promise":
    case "success":
      check2(def.innerType);
      break;
    case "pipe":
      check2(def.in);
      check2(def.out);
      break;
    case "function":
      check2(def.input);
      check2(def.output);
      break;
    // `$ZodLazy` caches its inner on the def, so a resolved edge is followed exactly
    case "lazy": {
      const inner = def._cachedInner ?? (resolve ? inst._zod.innerType : void 0);
      merge2(inner ? isRecursive(inner, stack, false) : ASSUMED);
      break;
    }
    // a leaf by choice: `parts` are regex fragments, not data positions
    case "template_literal":
    // leaves
    case "string":
    case "number":
    case "int":
    case "boolean":
    case "bigint":
    case "symbol":
    case "undefined":
    case "null":
    case "void":
    case "never":
    case "any":
    case "unknown":
    case "date":
    case "nan":
    case "enum":
    case "literal":
    case "file":
    case "transform":
    case "custom":
      break;
    default: {
      kind;
      for (const key in def) {
        const desc = Object.getOwnPropertyDescriptor(def, key);
        if (!desc || desc.get)
          continue;
        const value = desc.value;
        if (!value || typeof value !== "object")
          continue;
        if (value._zod)
          check2(value);
        else if (Array.isArray(value))
          for (const el of value)
            check2(el);
      }
    }
  }
  stack.delete(inst);
  return settle(inst, result);
}
function settle(inst, answer) {
  if (answer !== ASSUMED)
    recursive.set(inst, answer === PROVEN);
  return answer;
}
function isRecursiveSchema(inst) {
  return isRecursive(inst, /* @__PURE__ */ new Set(), true) !== NONE;
}
function bucketFor(state, inst) {
  let bucket = state.buckets.get(inst);
  if (!bucket) {
    bucket = /* @__PURE__ */ new WeakMap();
    state.buckets.set(inst, bucket);
  }
  return bucket;
}
var handoff;
var open = [];
var memo = {
  alloc(_inst, payload, empty) {
    const bucket = handoff;
    if (!bucket)
      return empty;
    handoff = void 0;
    const entry = { value: empty, issues: null };
    bucket.set(payload.value, entry);
    open.push(entry);
    return empty;
  },
  guard(inst) {
    var _a3;
    (_a3 = inst._zod).deferred ?? (_a3.deferred = []);
    inst._zod.deferred.push(() => {
      const base = inst._zod.parse;
      const wrapped = (payload, ctx) => {
        if (ctx.direction !== "backward" && isBackEdge(ctx, payload.value))
          throw new $ZodCyclicError();
        return base(payload, ctx);
      };
      inst._zod.parse = wrapped;
      if (inst._zod.run === base)
        inst._zod.run = wrapped;
    });
  },
  attach(inst) {
    var _a3;
    let isRecursiveInst;
    let rechecked = false;
    let lastCtx;
    let lastBucket;
    (_a3 = inst._zod).deferred ?? (_a3.deferred = []);
    inst._zod.deferred.push(() => {
      const base = inst._zod.parse;
      const wrapped = (payload, ctx) => {
        if (isRecursiveInst === void 0) {
          const walked = isRecursive(inst, /* @__PURE__ */ new Set(), false);
          if (walked === NONE) {
            inst._zod.parse = base;
            if (inst._zod.run === wrapped)
              inst._zod.run = base;
            return base(payload, ctx);
          }
          if (walked === PROVEN || rechecked)
            isRecursiveInst = true;
          else
            rechecked = true;
        }
        const input2 = payload.value;
        if (!isRef(input2))
          return base(payload, ctx);
        let state = ctx[STATE];
        if (!state) {
          state = { buckets: /* @__PURE__ */ new WeakMap(), backEdges: void 0 };
          ctx[STATE] = state;
        }
        let bucket;
        if (lastCtx === ctx) {
          bucket = lastBucket;
        } else {
          bucket = bucketFor(state, inst);
          lastCtx = ctx;
          lastBucket = bucket;
        }
        const hit = bucket.get(input2);
        if (hit) {
          payload.value = hit.value;
          if (hit.issues) {
            if (hit.issues.length)
              payload.issues.push(...cloneIssues(hit.issues));
          } else {
            payload.memo = true;
            state.backEdges ?? (state.backEdges = /* @__PURE__ */ new WeakSet());
            state.backEdges.add(hit.value);
          }
          return payload;
        }
        handoff = bucket;
        const depth = open.length;
        const result = base(payload, ctx);
        handoff = void 0;
        const entry = open.length > depth ? open.pop() : void 0;
        if (result instanceof Promise) {
          return result.then((r) => {
            if (entry)
              entry.issues = r.issues.length ? cloneIssues(r.issues) : NO_ISSUES;
            return r;
          });
        }
        if (entry)
          entry.issues = result.issues.length ? cloneIssues(result.issues) : NO_ISSUES;
        return result;
      };
      inst._zod.parse = wrapped;
      if (inst._zod.run === base)
        inst._zod.run = wrapped;
    });
  }
};
function memoizer() {
  return memo;
}
function isBackEdge(ctx, value) {
  const backEdges = ctx[STATE]?.backEdges;
  return backEdges !== void 0 && isRef(value) && backEdges.has(value);
}

// tools/compiler/zod-locales.js
var zod_locales_exports = {};
__export(zod_locales_exports, {
  en: () => en_default
});

// tools/compiler/node_modules/zod/v4/locales/en.js
var error = () => {
  const Sizable = {
    string: { unit: "characters", verb: "to have" },
    file: { unit: "bytes", verb: "to have" },
    array: { unit: "items", verb: "to have" },
    set: { unit: "items", verb: "to have" },
    map: { unit: "entries", verb: "to have" }
  };
  function getSizing(origin) {
    return Sizable[origin] ?? null;
  }
  const FormatDictionary = {
    regex: "input",
    email: "email address",
    url: "URL",
    emoji: "emoji",
    uuid: "UUID",
    uuidv4: "UUIDv4",
    uuidv6: "UUIDv6",
    nanoid: "nanoid",
    guid: "GUID",
    cuid: "cuid",
    cuid2: "cuid2",
    ulid: "ULID",
    xid: "XID",
    ksuid: "KSUID",
    datetime: "ISO datetime",
    date: "ISO date",
    time: "ISO time",
    duration: "ISO duration",
    ipv4: "IPv4 address",
    ipv6: "IPv6 address",
    mac: "MAC address",
    cidrv4: "IPv4 range",
    cidrv6: "IPv6 range",
    base64: "base64-encoded string",
    base64url: "base64url-encoded string",
    json_string: "JSON string",
    e164: "E.164 number",
    currency_code: "currency code",
    credit_card: "credit card number",
    iban: "IBAN",
    jwt: "JWT",
    template_literal: "input"
  };
  const TypeDictionary = {
    // Compatibility: "nan" -> "NaN" for display
    nan: "NaN"
    // All other type names omitted - they fall back to raw values via ?? operator
  };
  function getTypeName(type, input2) {
    if (type === "number" && typeof input2 === "number" && !Number.isFinite(input2)) {
      return String(input2);
    }
    return TypeDictionary[type] ?? type;
  }
  return (issue2) => {
    switch (issue2.code) {
      case "invalid_type": {
        const expected = getTypeName(issue2.expected);
        const receivedType = parsedType(issue2.input);
        const received = getTypeName(receivedType, issue2.input);
        return `Invalid input: expected ${expected}, received ${received}`;
      }
      case "invalid_value":
        if (issue2.values.length === 1)
          return `Invalid input: expected ${stringifyPrimitive(issue2.values[0])}`;
        return `Invalid option: expected one of ${joinValues(issue2.values, "|")}`;
      case "too_big": {
        const adj = issue2.exact ? "exactly " : issue2.inclusive ? "<=" : "<";
        const sizing = getSizing(issue2.origin);
        if (sizing)
          return `Too big: expected ${issue2.origin ?? "value"} to have ${adj}${issue2.maximum.toString()} ${sizing.unit ?? "elements"}`;
        return `Too big: expected ${issue2.origin ?? "value"} to be ${adj}${issue2.maximum.toString()}`;
      }
      case "too_small": {
        const adj = issue2.exact ? "exactly " : issue2.inclusive ? ">=" : ">";
        const sizing = getSizing(issue2.origin);
        if (sizing) {
          return `Too small: expected ${issue2.origin} to have ${adj}${issue2.minimum.toString()} ${sizing.unit}`;
        }
        return `Too small: expected ${issue2.origin} to be ${adj}${issue2.minimum.toString()}`;
      }
      case "invalid_format": {
        const _issue = issue2;
        if (_issue.format === "starts_with") {
          return `Invalid string: must start with "${_issue.prefix}"`;
        }
        if (_issue.format === "ends_with")
          return `Invalid string: must end with "${_issue.suffix}"`;
        if (_issue.format === "includes")
          return `Invalid string: must include "${_issue.includes}"`;
        if (_issue.format === "regex")
          return `Invalid string: must match pattern ${_issue.pattern}`;
        return `Invalid ${FormatDictionary[_issue.format] ?? issue2.format}`;
      }
      case "not_multiple_of":
        return `Invalid number: must be a multiple of ${issue2.divisor}`;
      case "unrecognized_keys":
        return `Unrecognized key${issue2.keys.length > 1 ? "s" : ""}: ${joinValues(issue2.keys, ", ")}`;
      case "invalid_key":
        return `Invalid key in ${issue2.origin}`;
      case "invalid_union":
        if (issue2.options && Array.isArray(issue2.options) && issue2.options.length > 0) {
          const opts = issue2.options.map((o) => `'${o}'`).join(" | ");
          return `Invalid discriminator value. Expected ${opts}`;
        }
        if (issue2.inclusive === false) {
          return "Invalid input: more than one option matched";
        }
        return "Invalid input";
      case "invalid_element":
        return `Invalid value in ${issue2.origin}`;
      default:
        return `Invalid input`;
    }
  };
};
function en_default() {
  return {
    localeError: error()
  };
}

// tools/compiler/node_modules/zod/v4/core/registries.js
var _a2;
var $output = /* @__PURE__ */ Symbol("ZodOutput");
var $input = /* @__PURE__ */ Symbol("ZodInput");
var $ZodRegistry = class {
  constructor() {
    this._map = /* @__PURE__ */ new WeakMap();
    this._idmap = /* @__PURE__ */ new Map();
  }
  add(schema, ..._meta) {
    const meta3 = _meta[0];
    this._map.set(schema, meta3);
    if (meta3 && typeof meta3 === "object" && "id" in meta3) {
      this._idmap.set(meta3.id, schema);
    }
    return this;
  }
  clear() {
    this._map = /* @__PURE__ */ new WeakMap();
    this._idmap = /* @__PURE__ */ new Map();
    return this;
  }
  remove(schema) {
    const meta3 = this._map.get(schema);
    if (meta3 && typeof meta3 === "object" && "id" in meta3) {
      this._idmap.delete(meta3.id);
    }
    this._map.delete(schema);
    return this;
  }
  get(schema) {
    const p = schema._zod.parent;
    if (p) {
      const pm = { ...this.get(p) ?? {} };
      delete pm.id;
      const f = { ...pm, ...this._map.get(schema) };
      return Object.keys(f).length ? f : void 0;
    }
    return this._map.get(schema);
  }
  has(schema) {
    return this._map.has(schema);
  }
};
function registry() {
  return new $ZodRegistry();
}
(_a2 = globalThis).__zod_globalRegistry ?? (_a2.__zod_globalRegistry = registry());
var globalRegistry = globalThis.__zod_globalRegistry;

// tools/compiler/node_modules/zod/v4/core/compile.js
var INVALID = /* @__PURE__ */ Symbol.for("zod.compile.invalid");
var FALLBACK_FLAG = /* @__PURE__ */ Symbol.for("zod.compile.fallback");
var ZodCompileAsyncError = class extends Error {
  constructor(message = "z.compile does not support async refinements, transforms, or checks") {
    super(message);
    this.name = "ZodCompileAsyncError";
  }
};
var ZodCompileUnsupportedError = class extends Error {
  constructor(feature, islandable = true) {
    super(`z.compile does not support ${feature}; this schema must use the runtime parser`);
    this.name = "ZodCompileUnsupportedError";
    this.islandable = islandable;
  }
};
function compileValidator(schema, parser) {
  try {
    return compileFn(schema, { assertOnly: true });
  } catch {
    return parser;
  }
}
function compile(schema, options) {
  try {
    const parser = compileFn(schema);
    const clone2 = withParser(schema, parser);
    clone2._zod.bag.validator = compileValidator(schema, parser);
    return clone2;
  } catch (err) {
    if (options?.strict)
      throw err;
    return schema;
  }
}
function withParser(schema, parser) {
  if (isRecursiveSchema(schema)) {
    throw new ZodCompileUnsupportedError("a schema whose subtree contains a reference cycle");
  }
  const clone2 = clone(schema);
  const liveRun = schema._zod.run;
  const originalRun = liveRun.__originalRun ?? liveRun;
  const wrapped = (payload, ctx) => {
    if (ctx?.async || ctx?.direction === "backward" || ctx?.skipChecks || ctx?.[FALLBACK_FLAG]) {
      return originalRun(payload, ctx);
    }
    if (ctx && isBackEdge(ctx, payload.value)) {
      return originalRun(payload, ctx);
    }
    const out = parser(payload.value);
    if (out !== INVALID) {
      payload.value = out;
      return payload;
    }
    if (ctx)
      ctx[FALLBACK_FLAG] = true;
    return originalRun(payload, ctx);
  };
  wrapped.__originalRun = originalRun;
  clone2._zod.bag.fallbackRun = originalRun;
  clone2._zod.bag.validator = parser;
  clone2._zod.run = wrapped;
  if (!liveRun.__originalRun)
    installCompiledUserMethods(clone2, schema, parser);
  return clone2;
}
function installCompiledUserMethods(target, source, parser) {
  const targetAny = target;
  const sourceAny = source;
  if (typeof sourceAny.safeParse === "function") {
    const originalSafeParse = sourceAny.safeParse;
    targetAny.safeParse = (data, params) => {
      const out = parser(data);
      if (out !== INVALID) {
        return { success: true, data: out };
      }
      return originalSafeParse(data, params);
    };
  }
  if (typeof sourceAny.parse === "function") {
    const originalParse = sourceAny.parse;
    targetAny.parse = (data, params) => {
      const out = parser(data);
      if (out !== INVALID) {
        return out;
      }
      return originalParse(data, params);
    };
  }
}
function compileFn(schema, options) {
  let recursive2 = true;
  try {
    recursive2 = isRecursiveSchema(schema);
  } catch {
  }
  if (recursive2) {
    throw new ZodCompileUnsupportedError("a schema whose subtree contains a reference cycle");
  }
  const ctx = {
    constants: /* @__PURE__ */ new Map(),
    constantCounter: 0,
    varCounter: 0,
    definite: true
  };
  const doc = new Doc(["input"]);
  const outputAccessor = generateCheck(doc, ctx, schema, "input", !options?.assertOnly);
  doc.write(outputAccessor === null ? `return true;` : `return ${outputAccessor};`);
  const constantNames = ["INVALID", ...ctx.constants.keys()];
  const constantValues = [INVALID, ...ctx.constants.values()];
  const code = doc.content.join("\n");
  const fullCode = options?.debug ? constantNames.length > 0 ? `// Constants: ${constantNames.join(", ")}
${code}` : code : "";
  const F = Function;
  const factoryCode = `return (input) => {
${code}
}`;
  let fn;
  try {
    const factory = new F(...constantNames, factoryCode);
    fn = factory(...constantValues);
  } catch (err) {
    throw new ZodCompileUnsupportedError(`this schema (generated code failed to evaluate: ${err.message})`);
  }
  if (options?.debug) {
    fn.code = fullCode;
  }
  fn.definite = ctx.definite;
  return fn;
}
function addConstant(ctx, value) {
  for (const [name2, v] of ctx.constants) {
    if (v === value)
      return name2;
  }
  const name = `c${ctx.constantCounter++}`;
  ctx.constants.set(name, value);
  return name;
}
function addUserConstant(ctx, fn) {
  ctx.definite = false;
  return addConstant(ctx, fn);
}
function newVar(ctx) {
  return `v${ctx.varCounter++}`;
}
function runtimeRun(schema, value) {
  const result = schema._zod.run({ value, issues: [] }, {});
  if (result && typeof result.then === "function")
    return INVALID;
  const r = result;
  return r.issues.length === 0 ? r.value : INVALID;
}
function compileChild(doc, ctx, schema, accessor, needsValue = true) {
  const contentLen = doc.content.length;
  const constantCount = ctx.constants.size;
  const constantCounter = ctx.constantCounter;
  const varCounter = ctx.varCounter;
  try {
    return generateCheck(doc, ctx, schema, accessor, needsValue);
  } catch (err) {
    if (!(err instanceof ZodCompileUnsupportedError) || !err.islandable)
      throw err;
    doc.content.length = contentLen;
    if (ctx.constants.size > constantCount) {
      const trailing = Array.from(ctx.constants.keys()).slice(constantCount);
      for (const k of trailing)
        ctx.constants.delete(k);
    }
    ctx.constantCounter = constantCounter;
    ctx.varCounter = varCounter;
    return emitRuntimeIsland(doc, ctx, schema, accessor);
  }
}
function emitRuntimeIsland(doc, ctx, schema, accessor) {
  ctx.definite = false;
  const schemaConst = addConstant(ctx, schema);
  const runConst = addConstant(ctx, runtimeRun);
  const outVar = newVar(ctx);
  doc.write(`const ${outVar} = ${runConst}(${schemaConst}, ${accessor});`);
  doc.write(`if (${outVar} === INVALID) return INVALID;`);
  return outVar;
}
var WHEN_DEFAULTED_CHECKS = /* @__PURE__ */ new Set([
  "max_size",
  "min_size",
  "size_equals",
  "max_length",
  "min_length",
  "length_equals"
]);
function generateChecks(doc, ctx, schema, accessor) {
  const schemaChecks = schema._zod.def.checks;
  if (!schemaChecks || schemaChecks.length === 0)
    return accessor;
  let currentAccessor = accessor;
  for (const check2 of schemaChecks) {
    const def = check2._zod.def;
    if (def.when && !WHEN_DEFAULTED_CHECKS.has(def.check)) {
      throw new ZodCompileUnsupportedError(`check with a custom "when" condition`);
    }
    switch (def.check) {
      case "greater_than":
        generateGreaterThanCheck(doc, ctx, def, currentAccessor);
        break;
      case "less_than":
        generateLessThanCheck(doc, ctx, def, currentAccessor);
        break;
      case "multiple_of":
        generateMultipleOfCheck(doc, ctx, def, currentAccessor);
        break;
      case "number_format":
        generateNumberFormatCheck(doc, def, currentAccessor);
        break;
      case "min_length": {
        const min = numericOperand(def.minimum, "min_length");
        const len = codePointLengthVar(doc, ctx, currentAccessor, `${currentAccessor}.length >= ${min} && ${currentAccessor}.length < ${def.minimum * 2}`);
        doc.write(`if (${len} < ${min}) return INVALID;`);
        break;
      }
      case "max_length": {
        const max = numericOperand(def.maximum, "max_length");
        const len = codePointLengthVar(doc, ctx, currentAccessor, `${currentAccessor}.length > ${max}`);
        doc.write(`if (${len} > ${max}) return INVALID;`);
        break;
      }
      case "length_equals": {
        const exact = numericOperand(def.length, "length_equals");
        const len = codePointLengthVar(doc, ctx, currentAccessor, `${currentAccessor}.length >= ${exact} && ${currentAccessor}.length <= ${def.length * 2}`);
        doc.write(`if (${len} !== ${exact}) return INVALID;`);
        break;
      }
      case "min_size":
        doc.write(`if (${currentAccessor}.size < ${numericOperand(def.minimum, "min_size")}) return INVALID;`);
        break;
      case "max_size":
        doc.write(`if (${currentAccessor}.size > ${numericOperand(def.maximum, "max_size")}) return INVALID;`);
        break;
      case "size_equals":
        doc.write(`if (${currentAccessor}.size !== ${numericOperand(def.size, "size_equals")}) return INVALID;`);
        break;
      case "string_format":
        currentAccessor = generateStringFormatCheck(doc, ctx, def, currentAccessor);
        break;
      case "custom":
        currentAccessor = generateCustomRefineCheck(doc, ctx, check2, currentAccessor);
        break;
      case "bigint_format":
        generateBigIntFormatCheck(doc, def, currentAccessor);
        break;
      case "mime_type":
        generateMimeTypeCheck(doc, ctx, def, currentAccessor);
        break;
      case "property":
        generatePropertyCheck(doc, ctx, def, currentAccessor);
        break;
      case "properties":
        generatePropertiesChecks(doc, ctx, def, currentAccessor);
        break;
      case "overwrite": {
        const newAccessor = newVar(ctx);
        generateOverwriteCheck(doc, ctx, check2, currentAccessor, newAccessor);
        currentAccessor = newAccessor;
        break;
      }
      default: {
        void def;
        throw new ZodCompileUnsupportedError(`check type ${def.check}`);
      }
    }
  }
  return currentAccessor;
}
function codePointLengthVar(doc, ctx, accessor, inDoubt) {
  const cpLen = addConstant(ctx, codePointLength);
  const v = newVar(ctx);
  doc.write(`const ${v} = typeof ${accessor} === "string" && ${inDoubt} ? ${cpLen}(${accessor}) : ${accessor}.length;`);
  return v;
}
function numericOperand(value, label) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new ZodCompileUnsupportedError(`${label} bound of type ${typeof value}`);
  }
  return `${value}`;
}
function comparisonOperand(ctx, value) {
  if (typeof value === "bigint")
    return `${value}n`;
  if (typeof value === "number") {
    if (Number.isNaN(value))
      throw new ZodCompileUnsupportedError("comparison check with NaN bound");
    return `${value}`;
  }
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) {
      throw new ZodCompileUnsupportedError("comparison check with Invalid Date bound");
    }
    return addConstant(ctx, value);
  }
  throw new ZodCompileUnsupportedError(`comparison check bound of type ${typeof value}`);
}
function generateGreaterThanCheck(doc, ctx, def, accessor) {
  const op = def.inclusive ? "<" : "<=";
  doc.write(`if (${accessor} ${op} ${comparisonOperand(ctx, def.value)}) return INVALID;`);
}
function generateLessThanCheck(doc, ctx, def, accessor) {
  const op = def.inclusive ? ">" : ">=";
  doc.write(`if (${accessor} ${op} ${comparisonOperand(ctx, def.value)}) return INVALID;`);
}
function generateMultipleOfCheck(doc, ctx, def, accessor) {
  if (typeof def.value === "bigint") {
    if (def.value === BigInt(0))
      throw new ZodCompileUnsupportedError("multiple_of check with a zero divisor");
    doc.write(`if (${accessor} % ${def.value}n !== 0n) return INVALID;`);
  } else {
    const remainder = addConstant(ctx, floatSafeRemainder);
    doc.write(`if (${remainder}(${accessor}, ${numericOperand(def.value, "multiple_of")}) !== 0) return INVALID;`);
  }
}
function generateNumberFormatCheck(doc, def, accessor) {
  const format = def.format;
  switch (format) {
    case "safeint":
      doc.write(`if (!Number.isSafeInteger(${accessor})) return INVALID;`);
      break;
    case "int32":
      doc.write(`if (!Number.isInteger(${accessor}) || ${accessor} < -2147483648 || ${accessor} > 2147483647) return INVALID;`);
      break;
    case "uint32":
      doc.write(`if (!Number.isInteger(${accessor}) || ${accessor} < 0 || ${accessor} > 4294967295) return INVALID;`);
      break;
    case "float32":
      doc.write(`if (!Number.isFinite(${accessor}) || ${accessor} < -3.4028234663852886e38 || ${accessor} > 3.4028234663852886e38) return INVALID;`);
      break;
    case "float64":
      doc.write(`if (!Number.isFinite(${accessor})) return INVALID;`);
      break;
    default: {
      void format;
      throw new ZodCompileUnsupportedError(`number format ${format}`);
    }
  }
}
function generateBigIntFormatCheck(doc, def, accessor) {
  const format = def.format;
  if (!format)
    return;
  switch (format) {
    case "int64":
      doc.write(`if (${accessor} < -9223372036854775808n || ${accessor} > 9223372036854775807n) return INVALID;`);
      break;
    case "uint64":
      doc.write(`if (${accessor} < 0n || ${accessor} > 18446744073709551615n) return INVALID;`);
      break;
    default: {
      void format;
      throw new ZodCompileUnsupportedError(`bigint format ${format}`);
    }
  }
}
function generateMimeTypeCheck(doc, ctx, def, accessor) {
  const mimeTypes = def.mime;
  if (mimeTypes && mimeTypes.length > 0) {
    const mimeSet = addConstant(ctx, new Set(mimeTypes));
    doc.write(`if (!${mimeSet}.has(${accessor}.type)) return INVALID;`);
  }
}
function generatePropertiesChecks(doc, ctx, def, accessor) {
  if (def.when) {
    throw new ZodCompileUnsupportedError(`check with a custom "when" condition`);
  }
  doc.write(`if (${accessor} == null) return INVALID;`);
  const shape = def.shape;
  for (const key of Reflect.ownKeys(shape)) {
    const keyExpr = typeof key === "symbol" ? addConstant(ctx, key) : esc(key);
    const inputVar = newVar(ctx);
    doc.write(`const ${inputVar} = ${accessor}[${keyExpr}];`);
    compileChild(doc, ctx, shape[key], inputVar, false);
  }
}
function generatePropertyCheck(doc, ctx, def, accessor) {
  const propAccessor = `${accessor}[${JSON.stringify(def.property)}]`;
  generateCheck(doc, ctx, def.schema, propAccessor);
}
function generateOverwriteCheck(doc, ctx, check2, currentAccessor, newAccessor) {
  const tx = check2._zod.def.tx;
  if (!tx) {
    throw new ZodCompileUnsupportedError("overwrite check without a transform function");
  }
  if (isAsyncFunction(tx)) {
    throw new ZodCompileAsyncError("z.compile: async overwrite transforms are not supported");
  }
  const txConst = addConstant(ctx, tx);
  doc.write(`const ${newAccessor} = ${txConst}(${currentAccessor});`);
}
function throwAsync() {
  throw new $ZodAsyncError();
}
function pushIssue(issue2) {
  this.issues.push(issue2);
}
function generateCustomRefineCheck(doc, ctx, check2, accessor) {
  const def = check2._zod.def;
  if (def.fn) {
    if (isAsyncFunction(def.fn)) {
      throw new ZodCompileAsyncError("z.compile: async .refine() predicates are not supported");
    }
    const fnConst = addUserConstant(ctx, def.fn);
    const throwAsyncConst = addConstant(ctx, throwAsync);
    const resVar = newVar(ctx);
    doc.write(`const ${resVar} = ${fnConst}(${accessor});`);
    doc.write(`if (${resVar} instanceof Promise) ${throwAsyncConst}();`);
    doc.write(`if (!${resVar}) return INVALID;`);
    return accessor;
  }
  if (check2._zod.check) {
    if (isAsyncFunction(check2._zod.check)) {
      throw new ZodCompileAsyncError("z.compile: async .superRefine() / check functions are not supported");
    }
    const checkFn = check2._zod.check;
    const helperFn = (value) => {
      const fakePayload = { value, issues: [], addIssue: pushIssue };
      const result = checkFn(fakePayload);
      if (result instanceof Promise)
        throwAsync();
      return fakePayload.issues.length === 0 ? fakePayload.value : INVALID;
    };
    const helperConst = addUserConstant(ctx, helperFn);
    const outVar = newVar(ctx);
    doc.write(`const ${outVar} = ${helperConst}(${accessor});`);
    doc.write(`if (${outVar} === INVALID) return INVALID;`);
    return outVar;
  }
  throw new ZodCompileUnsupportedError("custom check without a predicate or check function");
}
var PATTERN_IS_COMPLETE = /* @__PURE__ */ new Set([
  "cidrv4",
  "cuid",
  "cuid2",
  "date",
  "datetime",
  "duration",
  "e164",
  "email",
  "emoji",
  "ends_with",
  "guid",
  "includes",
  "ipv4",
  "ksuid",
  "lowercase",
  "mac",
  "nanoid",
  "regex",
  "starts_with",
  "time",
  "ulid",
  "uppercase",
  "uuid",
  "xid"
]);
function generateStringFormatCheck(doc, ctx, def, accessor, needsValue = true) {
  const fmt = def.format;
  if (fmt === "base64") {
    const validator = addConstant(ctx, isValidBase64);
    doc.write(`if (!${validator}(${accessor})) return INVALID;`);
    return accessor;
  }
  if (fmt === "base64url") {
    const validator = addConstant(ctx, isValidBase64URL);
    doc.write(`if (!${validator}(${accessor})) return INVALID;`);
    return accessor;
  }
  if (fmt === "jwt") {
    const validator = addConstant(ctx, isValidJWT);
    const alg = addConstant(ctx, def.alg ?? null);
    doc.write(`if (!${validator}(${accessor}, ${alg})) return INVALID;`);
    return accessor;
  }
  if (fmt === "ipv6") {
    const validator = addConstant(ctx, isValidIPv6);
    doc.write(`if (!${validator}(${accessor})) return INVALID;`);
    return accessor;
  }
  if (fmt === "cidrv6") {
    const validator = addConstant(ctx, isValidCIDRv6);
    doc.write(`if (!${validator}(${accessor})) return INVALID;`);
    return accessor;
  }
  if (fmt === "credit_card") {
    const validator = addConstant(ctx, isValidCreditCard);
    doc.write(`if (!${validator}(${accessor})) return INVALID;`);
    return accessor;
  }
  if (fmt === "iban") {
    const validator = addConstant(ctx, isValidIBAN);
    doc.write(`if (!${validator}(${accessor})) return INVALID;`);
    return accessor;
  }
  const formatDef = def;
  if (fmt === "url" || fmt === "httpurl" || formatDef.normalize || formatDef.hostname !== void 0 || formatDef.protocol !== void 0) {
    const parseConst = addConstant(ctx, validateURL);
    const defConst = addConstant(ctx, def);
    const trimVar = newVar(ctx);
    const urlVar = newVar(ctx);
    doc.write(`const ${trimVar} = ${accessor}.trim();`);
    doc.write(`const ${urlVar} = ${parseConst}(${trimVar}, ${defConst});`);
    doc.write(`if (typeof ${urlVar} === "number") return INVALID;`);
    if (formatDef.hostname !== void 0) {
      const hostnameConst = addConstant(ctx, urlHostnameOk);
      doc.write(`if (!${hostnameConst}(${urlVar}, ${defConst}.hostname)) return INVALID;`);
    }
    if (formatDef.protocol !== void 0) {
      const protocolConst = addConstant(ctx, urlProtocolOk);
      doc.write(`if (!${protocolConst}(${urlVar}, ${defConst}.protocol)) return INVALID;`);
    }
    if (!needsValue)
      return null;
    const outputVar = newVar(ctx);
    const outputExpr = formatDef.normalize ? `${urlVar}.href` : `${addConstant(ctx, stripTabAndNewline)}(${trimVar})`;
    doc.write(`const ${outputVar} = ${outputExpr};`);
    return outputVar;
  }
  const customFn = def.fn;
  if (customFn) {
    if (isAsyncFunction(customFn))
      throw new ZodCompileUnsupportedError(`async string format ${fmt}`);
    const fnConst = addConstant(ctx, customFn);
    doc.write(`if (!${fnConst}(${accessor})) return INVALID;`);
    return accessor;
  }
  if (PATTERN_IS_COMPLETE.has(fmt) && def.pattern) {
    const patternConst = addConstant(ctx, def.pattern);
    doc.write(`${patternConst}.lastIndex = 0;`);
    doc.write(`if (!${patternConst}.test(${accessor})) return INVALID;`);
    return accessor;
  }
  const format = def.format;
  switch (format) {
    case "regex":
      throw new ZodCompileUnsupportedError("regex format without a pattern");
    case "lowercase":
      doc.write(`if (${accessor} !== ${accessor}.toLowerCase()) return INVALID;`);
      break;
    case "uppercase":
      doc.write(`if (${accessor} !== ${accessor}.toUpperCase()) return INVALID;`);
      break;
    case "includes":
      doc.write(`if (!${accessor}.includes(${esc(def.includes)})) return INVALID;`);
      break;
    case "starts_with": {
      const prefix = def.prefix;
      doc.write(`if (${accessor}.slice(0, ${prefix.length}) !== ${esc(prefix)}) return INVALID;`);
      break;
    }
    case "ends_with": {
      const suffix = def.suffix;
      doc.write(`if (${accessor}.slice(-${suffix.length}) !== ${esc(suffix)}) return INVALID;`);
      break;
    }
    default: {
      void format;
      throw new ZodCompileUnsupportedError(`string format ${format}`);
    }
  }
  return accessor;
}
function generateCheck(doc, ctx, schema, accessor, needsValue = true) {
  const def = schema._zod.def;
  const type = def.type;
  if (def.coerce) {
    throw new ZodCompileUnsupportedError(`coercion (z.coerce.${type}())`);
  }
  const buildsValue = needsValue || !!def.checks?.length;
  let typeAccessor;
  switch (type) {
    case "string":
      typeAccessor = generateStringCheck(doc, ctx, schema, accessor, buildsValue);
      break;
    case "number":
      typeAccessor = generateNumberCheck(doc, schema, accessor);
      break;
    case "boolean":
      typeAccessor = generateBooleanCheck(doc, accessor);
      break;
    case "bigint":
      typeAccessor = generateBigIntCheck(doc, schema, accessor);
      break;
    case "symbol":
      typeAccessor = generateSymbolCheck(doc, accessor);
      break;
    case "undefined":
      typeAccessor = generateUndefinedCheck(doc, accessor);
      break;
    case "null":
      typeAccessor = generateNullCheck(doc, accessor);
      break;
    case "any":
    case "unknown":
      typeAccessor = accessor;
      break;
    case "never":
      doc.write("return INVALID;");
      typeAccessor = accessor;
      break;
    case "void":
      typeAccessor = generateVoidCheck(doc, accessor);
      break;
    case "nan":
      typeAccessor = generateNaNCheck(doc, accessor);
      break;
    case "date":
      typeAccessor = generateDateCheck(doc, accessor);
      break;
    case "object":
      typeAccessor = generateObjectCheck(doc, ctx, schema, accessor, buildsValue);
      break;
    case "optional":
      typeAccessor = generateOptionalCheck(doc, ctx, schema, accessor, buildsValue);
      break;
    case "nullable":
      typeAccessor = generateNullableCheck(doc, ctx, schema, accessor, buildsValue);
      break;
    case "array":
      typeAccessor = generateArrayCheck(doc, ctx, schema, accessor, buildsValue);
      break;
    case "literal":
      typeAccessor = generateLiteralCheck(doc, ctx, schema, accessor);
      break;
    case "enum":
      typeAccessor = generateEnumCheck(doc, ctx, schema, accessor);
      break;
    case "readonly": {
      const innerOut = generateWrapperCheck(doc, ctx, schema, accessor);
      const frozenVar = newVar(ctx);
      doc.write(`const ${frozenVar} = Object.freeze(${innerOut});`);
      typeAccessor = frozenVar;
      break;
    }
    case "success":
      generateWrapperCheck(doc, ctx, schema, accessor);
      typeAccessor = "true";
      break;
    case "default":
    case "prefault":
      typeAccessor = generateDefaultCheck(doc, ctx, schema, accessor);
      break;
    case "nonoptional":
      typeAccessor = generateNonOptionalCheck(doc, ctx, schema, accessor);
      break;
    case "tuple":
      typeAccessor = generateTupleCheck(doc, ctx, schema, accessor);
      break;
    case "union":
      typeAccessor = generateUnionCheck(doc, ctx, schema, accessor);
      break;
    case "intersection":
      typeAccessor = generateIntersectionCheck(doc, ctx, schema, accessor);
      break;
    case "record":
      typeAccessor = generateRecordCheck(doc, ctx, schema, accessor);
      break;
    case "map":
      typeAccessor = generateMapCheck(doc, ctx, schema, accessor);
      break;
    case "set":
      typeAccessor = generateSetCheck(doc, ctx, schema, accessor);
      break;
    case "file":
      typeAccessor = generateFileCheck(doc, accessor);
      break;
    case "template_literal":
      typeAccessor = generateTemplateLiteralCheck(doc, ctx, schema, accessor);
      break;
    case "lazy":
      typeAccessor = generateLazyCheck(doc, ctx, schema, accessor);
      break;
    case "pipe":
      typeAccessor = generatePipeCheck(doc, ctx, schema, accessor);
      break;
    case "custom":
      typeAccessor = generateCustomCheck(doc, ctx, schema, accessor);
      break;
    case "transform":
      typeAccessor = generateTransformCheck(doc, ctx, schema, accessor);
      break;
    case "catch":
      typeAccessor = generateCatchCheck(doc, ctx, schema, accessor);
      break;
    default: {
      void type;
      throw new ZodCompileUnsupportedError(`schema type ${type}`);
    }
  }
  if (typeAccessor === null)
    return null;
  return generateChecks(doc, ctx, schema, typeAccessor);
}
function generateStringCheck(doc, ctx, schema, accessor, needsValue = true) {
  doc.write(`if (typeof ${accessor} !== "string") return INVALID;`);
  const def = schema._zod.def;
  if (def.format === void 0)
    return accessor;
  return generateStringFormatCheck(doc, ctx, def, accessor, needsValue);
}
function generateNumberCheck(doc, schema, accessor) {
  doc.write(`if (typeof ${accessor} !== "number" || !Number.isFinite(${accessor})) return INVALID;`);
  const def = schema._zod.def;
  if (def.check === "number_format" && def.format) {
    generateNumberFormatCheck(doc, { format: def.format }, accessor);
  }
  return accessor;
}
function generateBooleanCheck(doc, accessor) {
  doc.write(`if (typeof ${accessor} !== "boolean") return INVALID;`);
  return accessor;
}
function generateBigIntCheck(doc, schema, accessor) {
  doc.write(`if (typeof ${accessor} !== "bigint") return INVALID;`);
  const def = schema._zod.def;
  if (def.format) {
    switch (def.format) {
      case "int64":
        doc.write(`if (${accessor} < -9223372036854775808n || ${accessor} > 9223372036854775807n) return INVALID;`);
        break;
      case "uint64":
        doc.write(`if (${accessor} < 0n || ${accessor} > 18446744073709551615n) return INVALID;`);
        break;
    }
  }
  return accessor;
}
function generateSymbolCheck(doc, accessor) {
  doc.write(`if (typeof ${accessor} !== "symbol") return INVALID;`);
  return accessor;
}
function generateUndefinedCheck(doc, accessor) {
  doc.write(`if (${accessor} !== undefined) return INVALID;`);
  return accessor;
}
function generateNullCheck(doc, accessor) {
  doc.write(`if (${accessor} !== null) return INVALID;`);
  return accessor;
}
function generateVoidCheck(doc, accessor) {
  doc.write(`if (${accessor} !== undefined) return INVALID;`);
  return accessor;
}
function generateNaNCheck(doc, accessor) {
  doc.write(`if (typeof ${accessor} !== "number" || !Number.isNaN(${accessor})) return INVALID;`);
  return accessor;
}
function generateDateCheck(doc, accessor) {
  doc.write(`if (!(${accessor} instanceof Date) || Number.isNaN(${accessor}.getTime())) return INVALID;`);
  return accessor;
}
function generateObjectCheck(doc, ctx, schema, accessor, buildsValue = true) {
  const def = schema._zod.def;
  doc.write(`if (typeof ${accessor} !== "object" || ${accessor} === null || Array.isArray(${accessor})) return INVALID;`);
  const shape = def.shape;
  const keys = Object.keys(shape);
  const symbolKeys = Object.getOwnPropertySymbols(shape);
  const allKeys = symbolKeys.length ? [...keys, ...symbolKeys] : keys;
  const keyExpr = (k) => typeof k === "symbol" ? addConstant(ctx, k) : esc(k);
  const propKey = (k) => typeof k === "symbol" ? `[${keyExpr(k)}]` : esc(k);
  const propShape = shape;
  if (keys.includes("__proto__")) {
    throw new ZodCompileUnsupportedError('object shape key "__proto__"');
  }
  const propOutputs = /* @__PURE__ */ new Map();
  for (const key of allKeys) {
    const propSchema = propShape[key];
    const kx = keyExpr(key);
    const inputVar = newVar(ctx);
    doc.write(`const ${inputVar} = ${accessor}[${kx}];`);
    if (propSchema._zod.optin !== void 0) {
      const outputVar2 = newVar(ctx);
      doc.write(`let ${outputVar2} = (() => {`);
      doc.indented((d) => {
        const outputAccessor = compileChild(d, ctx, propSchema, inputVar);
        d.write(`return ${outputAccessor};`);
      });
      doc.write(`})();`);
      if (propSchema._zod.optout === "optional") {
        doc.write(`if (${outputVar2} === INVALID) {`);
        doc.indented((d) => {
          d.write(`if (${kx} in ${accessor}) return INVALID;`);
          d.write(`${outputVar2} = undefined;`);
        });
        doc.write(`}`);
      } else {
        doc.write(`if (${outputVar2} === INVALID) return INVALID;`);
      }
      propOutputs.set(key, outputVar2);
    } else {
      if (requiresPresenceCheck(propSchema)) {
        doc.write(`if (!(${kx} in ${accessor})) return INVALID;`);
      }
      const outputAccessor = compileChild(doc, ctx, propSchema, inputVar, buildsValue);
      if (outputAccessor !== null)
        propOutputs.set(key, outputAccessor);
    }
  }
  const catchall = def.catchall;
  let unknownKeysMode = "none";
  if (catchall) {
    const catchallType = catchall._zod.def.type;
    if (catchallType === "never") {
      const condition = keys.map((k) => `k !== ${esc(k)}`).join(" && ") || "true";
      doc.write(`for (const k in ${accessor}) {`);
      doc.indented((d) => {
        d.write(`if (${condition}) return INVALID;`);
      });
      doc.write(`}`);
    } else if ((catchallType === "unknown" || catchallType === "any") && !catchall._zod.def.checks?.length) {
      unknownKeysMode = "passthrough";
    } else {
      unknownKeysMode = "schema";
    }
  }
  const outputVar = newVar(ctx);
  const hasConditionalKeys = allKeys.some((k) => mayOmitUndefined(propShape[k]) || dropsWhenAbsent(propShape[k]));
  if (!buildsValue) {
    if (unknownKeysMode === "schema") {
      const knownSet = keys.length > 0 ? addConstant(ctx, new Set(keys)) : null;
      doc.write(`for (const k in ${accessor}) {`);
      doc.indented((d) => {
        d.write(`if (k === "__proto__") continue;`);
        if (knownSet)
          d.write(`if (${knownSet}.has(k)) continue;`);
        const valVar = newVar(ctx);
        d.write(`const ${valVar} = ${accessor}[k];`);
        compileChild(d, ctx, catchall, valVar, false);
      });
      doc.write(`}`);
    }
    return null;
  }
  if (!hasConditionalKeys) {
    const propLiterals = allKeys.map((k) => `${propKey(k)}: ${propOutputs.get(k)}`).join(", ");
    doc.write(`const ${outputVar} = { ${propLiterals} };`);
  } else {
    doc.write(`const ${outputVar} = {};`);
    for (const k of allKeys) {
      const kx = keyExpr(k);
      const out = propOutputs.get(k);
      if (dropsWhenAbsent(propShape[k])) {
        doc.write(`if (${kx} in ${accessor}) ${outputVar}[${kx}] = ${out};`);
      } else if (mayOmitUndefined(propShape[k])) {
        doc.write(`if (${out} !== undefined || ${kx} in ${accessor}) ${outputVar}[${kx}] = ${out};`);
      } else {
        doc.write(`${outputVar}[${kx}] = ${out};`);
      }
    }
  }
  if (unknownKeysMode !== "none") {
    const knownSet = keys.length > 0 ? addConstant(ctx, new Set(keys)) : null;
    doc.write(`for (const k in ${accessor}) {`);
    doc.indented((d) => {
      d.write(`if (k === "__proto__") continue;`);
      if (knownSet)
        d.write(`if (${knownSet}.has(k)) continue;`);
      if (unknownKeysMode === "passthrough") {
        d.write(`${outputVar}[k] = ${accessor}[k];`);
      } else {
        const valVar = newVar(ctx);
        d.write(`const ${valVar} = ${accessor}[k];`);
        const catchallOut = compileChild(d, ctx, catchall, valVar);
        d.write(`${outputVar}[k] = ${catchallOut};`);
      }
    });
    doc.write(`}`);
  }
  return outputVar;
}
function generateOptionalCheck(doc, ctx, schema, accessor, buildsValue = true) {
  const def = schema._zod.def;
  if (isExactOptional(schema)) {
    return generateCheck(doc, ctx, def.innerType, accessor, buildsValue);
  }
  if (def.innerType._zod.optin === "defaulted") {
    const outputVar2 = newVar(ctx);
    const branchVar = newVar(ctx);
    doc.write(`let ${outputVar2};`);
    doc.write(`if (${accessor} === undefined) {`);
    doc.indented((d) => {
      d.write(`const ${branchVar} = (() => {`);
      d.indented((d2) => {
        const innerOutput = generateCheck(d2, ctx, def.innerType, accessor);
        d2.write(`return ${innerOutput};`);
      });
      d.write(`})();`);
      d.write(`if (${branchVar} !== INVALID) ${outputVar2} = ${branchVar};`);
    });
    doc.write(`} else {`);
    doc.indented((d) => {
      const innerOutput = generateCheck(d, ctx, def.innerType, accessor);
      d.write(`${outputVar2} = ${innerOutput};`);
    });
    doc.write(`}`);
    return outputVar2;
  }
  const outputVar = buildsValue ? newVar(ctx) : null;
  if (outputVar)
    doc.write(`let ${outputVar};`);
  doc.write(`if (${accessor} !== undefined) {`);
  doc.indented((d) => {
    const innerOutput = generateCheck(d, ctx, def.innerType, accessor, buildsValue);
    if (outputVar && innerOutput !== null)
      d.write(`${outputVar} = ${innerOutput};`);
  });
  doc.write(`}`);
  return outputVar;
}
function isExactOptional(schema) {
  return schema._zod.traits?.has("$ZodExactOptional") === true;
}
function requiresPresenceCheck(schema) {
  return schema._zod.optin === void 0 && fastPathAcceptsAbsence(schema);
}
function fastPathAcceptsAbsence(schema) {
  if (schema._zod.def.coerce)
    return true;
  const def = schema._zod.def;
  switch (def.type) {
    case "any":
    case "unknown":
    case "undefined":
    case "void":
    case "default":
    case "prefault":
    case "transform":
    case "custom":
    case "lazy":
      return true;
    case "string":
    case "number":
    case "boolean":
    case "bigint":
    case "symbol":
    case "null":
    case "never":
    case "nan":
    case "date":
    case "object":
    case "array":
    case "tuple":
    case "record":
    case "map":
    case "set":
    case "file":
    case "template_literal":
      return false;
    case "nonoptional":
      return def.innerType ? fastPathAcceptsAbsence(def.innerType) : false;
    case "literal":
      return !!def.values?.includes(void 0);
    case "enum":
      return !!schema._zod.values?.has(void 0);
    case "optional":
    case "nullable":
    case "readonly":
    case "success":
      return def.innerType ? fastPathAcceptsAbsence(def.innerType) : true;
    case "catch":
      return true;
    case "union":
      return def.options ? def.options.some(fastPathAcceptsAbsence) : true;
    case "intersection":
      if (!def.left || !def.right)
        return true;
      return fastPathAcceptsAbsence(def.left) && fastPathAcceptsAbsence(def.right);
    case "pipe":
      return def.in ? fastPathAcceptsAbsence(def.in) : true;
    default:
      return true;
  }
}
function dropsWhenAbsent(schema) {
  return schema._zod.optin === "optional" && schema._zod.optout === "optional";
}
function mayOmitUndefined(schema) {
  return (schema._zod.optin !== "defaulted" || schema._zod.optout === "optional") && mayOutputUndefined(schema);
}
function mayOutputUndefined(schema) {
  const def = schema._zod.def;
  switch (def.type) {
    case "string":
    case "number":
    case "boolean":
    case "bigint":
    case "symbol":
    case "null":
    case "nan":
    case "date":
    case "object":
    case "array":
    case "tuple":
    case "record":
    case "map":
    case "set":
    case "file":
    case "template_literal":
    case "never":
    case "success":
      return false;
    case "literal":
      return !!def.values?.includes(void 0);
    case "enum":
      return !!schema._zod.values?.has(void 0);
    case "optional":
      return true;
    case "nullable":
    case "readonly":
    case "nonoptional":
      return def.innerType ? mayOutputUndefined(def.innerType) : true;
    case "union":
      return def.options ? def.options.some(mayOutputUndefined) : true;
    case "intersection":
      return !def.left || !def.right || mayOutputUndefined(def.left) || mayOutputUndefined(def.right);
    case "pipe":
      return def.out ? mayOutputUndefined(def.out) : true;
    default:
      return true;
  }
}
function generateNullableCheck(doc, ctx, schema, accessor, buildsValue = true) {
  const def = schema._zod.def;
  const outputVar = buildsValue ? newVar(ctx) : null;
  if (outputVar)
    doc.write(`let ${outputVar} = null;`);
  doc.write(`if (${accessor} !== null) {`);
  doc.indented((d) => {
    const innerOutput = generateCheck(d, ctx, def.innerType, accessor, buildsValue);
    if (outputVar && innerOutput !== null)
      d.write(`${outputVar} = ${innerOutput};`);
  });
  doc.write(`}`);
  return outputVar;
}
function generateSizeGate(doc, schema, size) {
  for (const [max, check2] of sizeCaps(schema._zod.def.checks)) {
    doc.write(`if (${size} > ${numericOperand(max, check2._zod.def.check)}) return INVALID;`);
  }
}
function generateArrayCheck(doc, ctx, schema, accessor, buildsValue = true) {
  const def = schema._zod.def;
  doc.write(`if (!Array.isArray(${accessor})) return INVALID;`);
  generateSizeGate(doc, schema, `${accessor}.length`);
  const outputVar = buildsValue ? newVar(ctx) : null;
  const iVar = newVar(ctx);
  const elemVar = newVar(ctx);
  if (outputVar)
    doc.write(`const ${outputVar} = new Array(${accessor}.length);`);
  doc.write(`for (let ${iVar} = 0; ${iVar} < ${accessor}.length; ${iVar}++) {`);
  doc.indented((d) => {
    d.write(`const ${elemVar} = ${accessor}[${iVar}];`);
    const elemOutput = compileChild(d, ctx, def.element, elemVar, buildsValue);
    if (outputVar && elemOutput !== null)
      d.write(`${outputVar}[${iVar}] = ${elemOutput};`);
  });
  doc.write(`}`);
  return outputVar;
}
function generateLiteralCheck(doc, ctx, schema, accessor) {
  const def = schema._zod.def;
  const values = def.values;
  if (values.length !== 1) {
    const literalSet = addConstant(ctx, new Set(values));
    doc.write(`if (!${literalSet}.has(${accessor})) return INVALID;`);
    return accessor;
  }
  const value = values[0];
  if (typeof value === "number" && Number.isNaN(value)) {
    const literalSet = addConstant(ctx, new Set(values));
    doc.write(`if (!${literalSet}.has(${accessor})) return INVALID;`);
    return accessor;
  }
  if (typeof value === "string") {
    doc.write(`if (${accessor} !== ${esc(value)}) return INVALID;`);
  } else if (typeof value === "number" || typeof value === "boolean") {
    doc.write(`if (${accessor} !== ${value}) return INVALID;`);
  } else if (value === null) {
    doc.write(`if (${accessor} !== null) return INVALID;`);
  } else if (value === void 0) {
    doc.write(`if (${accessor} !== undefined) return INVALID;`);
  } else if (typeof value === "bigint") {
    doc.write(`if (${accessor} !== ${value}n) return INVALID;`);
  } else {
    throw new ZodCompileUnsupportedError(`literal type ${typeof value}`);
  }
  return accessor;
}
function generateEnumCheck(doc, ctx, schema, accessor) {
  const values = schema._zod.values;
  if (!values) {
    throw new ZodCompileUnsupportedError("enum schema without enumerated values");
  }
  const enumSet = addConstant(ctx, values);
  doc.write(`if (!${enumSet}.has(${accessor})) return INVALID;`);
  return accessor;
}
function generateWrapperCheck(doc, ctx, schema, accessor) {
  const def = schema._zod.def;
  return generateCheck(doc, ctx, def.innerType, accessor);
}
function generateDefaultCheck(doc, ctx, schema, accessor) {
  const def = schema._zod.def;
  const descriptor = Object.getOwnPropertyDescriptor(schema._zod.def, "defaultValue");
  const defaultGetter = descriptor ? () => schema._zod.def.defaultValue : void 0;
  if (schema._zod.def.type === "prefault") {
    if (!defaultGetter) {
      return generateCheck(doc, ctx, def.innerType, accessor);
    }
    const defaultFn = addConstant(ctx, defaultGetter);
    const inputVar = newVar(ctx);
    doc.write(`let ${inputVar} = ${accessor};`);
    doc.write(`if (${accessor} === undefined) ${inputVar} = ${defaultFn}();`);
    return generateCheck(doc, ctx, def.innerType, inputVar);
  }
  const outputVar = newVar(ctx);
  if (defaultGetter) {
    const defaultFn = addConstant(ctx, defaultGetter);
    const cloneFn = addConstant(ctx, shallowClone);
    doc.write(`let ${outputVar};`);
    doc.write(`if (${accessor} === undefined) {`);
    doc.indented((d) => {
      d.write(`${outputVar} = ${cloneFn}(${defaultFn}());`);
    });
    doc.write(`} else {`);
    doc.indented((d) => {
      const innerOutput = generateCheck(d, ctx, def.innerType, accessor);
      d.write(`${outputVar} = ${innerOutput} === undefined ? ${cloneFn}(${defaultFn}()) : ${innerOutput};`);
    });
    doc.write(`}`);
  } else {
    doc.write(`let ${outputVar};`);
    doc.write(`if (${accessor} !== undefined) {`);
    doc.indented((d) => {
      const innerOutput = generateCheck(d, ctx, def.innerType, accessor);
      d.write(`${outputVar} = ${innerOutput};`);
    });
    doc.write(`}`);
  }
  return outputVar;
}
function generateNonOptionalCheck(doc, ctx, schema, accessor) {
  const def = schema._zod.def;
  const innerOutput = generateCheck(doc, ctx, def.innerType, accessor);
  const outputVar = newVar(ctx);
  doc.write(`const ${outputVar} = ${innerOutput};`);
  doc.write(`if (${outputVar} === undefined) return INVALID;`);
  return outputVar;
}
function generateTupleCheck(doc, ctx, schema, accessor) {
  const def = schema._zod.def;
  const items = def.items;
  const rest = def.rest;
  doc.write(`if (!Array.isArray(${accessor})) return INVALID;`);
  const optinStart = getTupleOptStart2(items, "optin");
  const optoutStart = getTupleOptStart2(items, "optout");
  if (rest) {
    doc.write(`if (${accessor}.length < ${optinStart}) return INVALID;`);
  } else {
    doc.write(`if (${accessor}.length < ${optinStart} || ${accessor}.length > ${items.length}) return INVALID;`);
  }
  const outputVar = newVar(ctx);
  doc.write(`const ${outputVar} = [];`);
  for (let i = 0; i < items.length; i++) {
    const itemSchema = items[i];
    if (i >= optoutStart) {
      doc.write(`if (${outputVar}.length === ${i}) {`);
      doc.indented((d) => {
        d.write(`if (${i} < ${accessor}.length) {`);
        d.indented((d2) => {
          const elemVar = newVar(ctx);
          d2.write(`const ${elemVar} = ${accessor}[${i}];`);
          const elemOutput = compileChild(d2, ctx, itemSchema, elemVar);
          d2.write(`${outputVar}[${i}] = ${elemOutput};`);
        });
        d.write(`} else {`);
        d.indented((d2) => {
          if (dropsWhenAbsent(itemSchema)) {
            d2.write(`${outputVar}.length = ${i};`);
            return;
          }
          const elemVar = newVar(ctx);
          const branchVar = newVar(ctx);
          d2.write(`const ${elemVar} = undefined;`);
          d2.write(`const ${branchVar} = (() => {`);
          d2.indented((d3) => {
            const elemOutput = compileChild(d3, ctx, itemSchema, elemVar);
            d3.write(`return ${elemOutput};`);
          });
          d2.write(`})();`);
          d2.write(`if (${branchVar} === INVALID || ${branchVar} === undefined) ${outputVar}.length = ${i};`);
          d2.write(`else ${outputVar}[${i}] = ${branchVar};`);
        });
        d.write(`}`);
      });
      doc.write(`}`);
    } else {
      const elemVar = newVar(ctx);
      doc.write(`const ${elemVar} = ${accessor}[${i}];`);
      const elemOutput = compileChild(doc, ctx, itemSchema, elemVar);
      doc.write(`${outputVar}[${i}] = ${elemOutput};`);
    }
  }
  if (rest) {
    const iVar = newVar(ctx);
    const elemVar = newVar(ctx);
    doc.write(`for (let ${iVar} = ${items.length}; ${iVar} < ${accessor}.length; ${iVar}++) {`);
    doc.indented((d) => {
      d.write(`const ${elemVar} = ${accessor}[${iVar}];`);
      const elemOutput = compileChild(d, ctx, rest, elemVar);
      d.write(`${outputVar}[${iVar}] = ${elemOutput};`);
    });
    doc.write(`}`);
  }
  return outputVar;
}
function getTupleOptStart2(items, key) {
  for (let i = items.length - 1; i >= 0; i--) {
    const omittable = key === "optin" ? items[i]._zod.optin !== void 0 : items[i]._zod.optout === "optional";
    if (!omittable)
      return i + 1;
  }
  return 0;
}
function generateUnionCheck(doc, ctx, schema, accessor) {
  const def = schema._zod.def;
  const options = def.options;
  if (def.discriminator) {
    return generateDiscriminatedUnionCheck(doc, ctx, def, accessor);
  }
  if (def.inclusive === false) {
    throw new ZodCompileUnsupportedError("exclusive unions (z.xor)");
  }
  if (options.length === 0) {
    doc.write("return INVALID;");
    return accessor;
  }
  if (options.length === 1) {
    return generateCheck(doc, ctx, options[0], accessor);
  }
  const allLiterals = options.every((opt) => opt._zod.def.type === "literal" && !opt._zod.def.checks?.length);
  if (allLiterals) {
    const values = new Set(options.flatMap((opt) => opt._zod.def.values));
    const valuesConst = addConstant(ctx, values);
    doc.write(`if (!${valuesConst}.has(${accessor})) return INVALID;`);
    return accessor;
  }
  const outputVar = newVar(ctx);
  doc.write(`let ${outputVar};`);
  for (let i = 0; i < options.length; i++) {
    const opt = options[i];
    if (i === 0) {
      doc.write(`${outputVar} = (() => {`);
    } else {
      doc.write(`if (${outputVar} === INVALID) ${outputVar} = (() => {`);
    }
    doc.indented((d) => {
      const branchOutput = generateCheck(d, ctx, opt, accessor);
      d.write(`return ${branchOutput};`);
    });
    doc.write(`})();`);
  }
  doc.write(`if (${outputVar} === INVALID) return INVALID;`);
  return outputVar;
}
function generateDiscriminatedUnionCheck(doc, ctx, def, accessor) {
  if (def.unionFallback) {
    throw new ZodCompileUnsupportedError("discriminated union with unionFallback");
  }
  if (def.options.length === 0) {
    doc.write("return INVALID;");
    return accessor;
  }
  const discVar = newVar(ctx);
  const outputVar = newVar(ctx);
  doc.write(`const ${discVar} = ${accessor}?.[${esc(def.discriminator)}];`);
  doc.write(`let ${outputVar};`);
  let firstBranch = true;
  const claimed = /* @__PURE__ */ new Set();
  for (const option of def.options) {
    const values = option._zod.propValues?.[def.discriminator];
    if (!values || values.size === 0) {
      throw new ZodCompileUnsupportedError("discriminated union option without static discriminator values");
    }
    for (const value of values) {
      if (claimed.has(value)) {
        throw new ZodCompileUnsupportedError(`duplicate discriminator value ${String(value)}`);
      }
      claimed.add(value);
    }
    const conditions = Array.from(values, (value) => literalEquality(ctx, discVar, value));
    const prefix = firstBranch ? "if" : "else if";
    doc.write(`${prefix} (${conditions.join(" || ")}) {`);
    doc.indented((d) => {
      const branchOutput = generateCheck(d, ctx, option, accessor);
      d.write(`${outputVar} = ${branchOutput};`);
    });
    doc.write(`}`);
    firstBranch = false;
  }
  doc.write(`else { return INVALID; }`);
  return outputVar;
}
function literalEquality(ctx, accessor, value) {
  if (typeof value === "string")
    return `${accessor} === ${esc(value)}`;
  if (typeof value === "number") {
    if (Number.isNaN(value))
      return `Number.isNaN(${accessor})`;
    return `${accessor} === ${value}`;
  }
  if (typeof value === "boolean")
    return `${accessor} === ${value}`;
  if (value === null)
    return `${accessor} === null`;
  if (value === void 0)
    return `${accessor} === undefined`;
  if (typeof value === "bigint")
    return `${accessor} === ${value}n`;
  if (typeof value === "symbol") {
    const symbolConst = addConstant(ctx, value);
    return `${accessor} === ${symbolConst}`;
  }
  throw new ZodCompileUnsupportedError(`literal discriminator value ${String(value)}`);
}
function generateIntersectionCheck(doc, ctx, schema, accessor) {
  const def = schema._zod.def;
  ctx.definite = false;
  const leftOutput = compileChild(doc, ctx, def.left, accessor);
  const rightOutput = compileChild(doc, ctx, def.right, accessor);
  const mergeConst = addConstant(ctx, mergeValues);
  const mergedVar = newVar(ctx);
  doc.write(`const ${mergedVar} = ${mergeConst}(${leftOutput}, ${rightOutput});`);
  doc.write(`if (!${mergedVar}.valid) return INVALID;`);
  return `${mergedVar}.data`;
}
function generateRecordCheck(doc, ctx, schema, accessor) {
  const def = schema._zod.def;
  const isPlainObjectConst = addConstant(ctx, isPlainObject);
  doc.write(`if (!${isPlainObjectConst}(${accessor})) return INVALID;`);
  const outputVar = newVar(ctx);
  const kVar = newVar(ctx);
  const valVar = newVar(ctx);
  doc.write(`const ${outputVar} = {};`);
  const recordDef = def;
  const keyValues = recordDef.partial ? void 0 : def.keyType._zod.values;
  if (keyValues) {
    const inputKeys = [];
    for (const key of keyValues) {
      if (!(typeof key === "string" || typeof key === "number" || typeof key === "symbol")) {
        throw new ZodCompileUnsupportedError(`record key value ${String(key)}`);
      }
      const inputKey = typeof key === "number" ? key.toString() : key;
      if (inputKey === "__proto__") {
        throw new ZodCompileUnsupportedError('record key "__proto__"');
      }
      inputKeys.push(inputKey);
      const keyConst = addConstant(ctx, key);
      const outKey = generateCheck(doc, ctx, def.keyType, keyConst);
      const valueVar = newVar(ctx);
      doc.write(`const ${valueVar} = ${accessor}[${literalPropertyKey(ctx, inputKey)}];`);
      const valOutput = compileChild(doc, ctx, def.valueType, valueVar);
      doc.write(`${outputVar}[${outKey}] = ${valOutput};`);
    }
    const knownKeysConst = addConstant(ctx, new Set(inputKeys));
    doc.write(`for (const ${kVar} in ${accessor}) {`);
    doc.indented((d) => {
      d.write(`if (${knownKeysConst}.has(${kVar})) continue;`);
      if (recordDef.mode === "loose") {
        d.write(`if (${kVar} !== "__proto__") ${outputVar}[${kVar}] = ${accessor}[${kVar}];`);
      } else {
        d.write(`return INVALID;`);
      }
    });
    doc.write(`}`);
    return outputVar;
  }
  const keyDef = def.keyType._zod.def;
  const keyIsBareString = keyDef.type === "string" && keyDef.format === void 0 && !keyDef.coerce && (keyDef.checks?.length ?? 0) === 0;
  if (!keyIsBareString) {
    const isLoose = def.mode === "loose";
    const keyFn = compileFn(def.keyType);
    if (keyFn.definite === false)
      ctx.definite = false;
    const keyFast = addConstant(ctx, keyFn);
    const numericConst = addConstant(ctx, number);
    const outKeyVar = newVar(ctx);
    emitOwnKeys(doc, ctx, accessor, kVar, (d) => {
      d.write(`let ${outKeyVar} = ${keyFast}(${kVar});`);
      d.write(`if (${outKeyVar} === INVALID && typeof ${kVar} === "string" && ${numericConst}.test(${kVar})) ${outKeyVar} = ${keyFast}(Number(${kVar}));`);
      if (isLoose) {
        d.write(`if (${outKeyVar} === INVALID) { ${outputVar}[${kVar}] = ${accessor}[${kVar}]; continue; }`);
      } else {
        d.write(`if (${outKeyVar} === INVALID) return INVALID;`);
      }
      d.write(`if (${outKeyVar} === "__proto__") continue;`);
      const valueVar = newVar(ctx);
      d.write(`const ${valueVar} = ${accessor}[${kVar}];`);
      const valOutput = compileChild(d, ctx, def.valueType, valueVar);
      d.write(`${outputVar}[${outKeyVar}] = ${valOutput};`);
    });
    return outputVar;
  }
  emitOwnKeys(doc, ctx, accessor, kVar, (d) => {
    d.write(`const ${valVar} = ${accessor}[${kVar}];`);
    const valOutput = compileChild(d, ctx, def.valueType, valVar);
    d.write(`${outputVar}[${kVar}] = ${valOutput};`);
  }, `return INVALID;`);
  return outputVar;
}
function emitOwnKeys(doc, ctx, accessor, kVar, body, onSymbol) {
  const propIsEnumerableConst = addConstant(ctx, Object.prototype.propertyIsEnumerable);
  const symsVar = newVar(ctx);
  const keysVar = newVar(ctx);
  const iVar = newVar(ctx);
  doc.write(`const ${symsVar} = Object.getOwnPropertySymbols(${accessor});`);
  doc.write(`const ${keysVar} = Object.getOwnPropertyNames(${accessor});`);
  doc.write(`for (let ${iVar} = 0; ${iVar} < ${keysVar}.length; ${iVar}++) {`);
  doc.indented((d) => {
    d.write(`const ${kVar} = ${keysVar}[${iVar}];`);
    d.write(`if (${kVar} === "__proto__" || !${propIsEnumerableConst}.call(${accessor}, ${kVar})) continue;`);
    body(d);
  });
  doc.write(`}`);
  doc.write(`for (let ${iVar} = 0; ${iVar} < ${symsVar}.length; ${iVar}++) {`);
  doc.indented((d) => {
    d.write(`const ${kVar} = ${symsVar}[${iVar}];`);
    d.write(`if (!${propIsEnumerableConst}.call(${accessor}, ${kVar})) continue;`);
    if (onSymbol)
      d.write(onSymbol);
    else
      body(d);
  });
  doc.write(`}`);
}
function literalPropertyKey(ctx, key) {
  if (typeof key === "string")
    return esc(key);
  return addConstant(ctx, key);
}
function generateMapCheck(doc, ctx, schema, accessor) {
  const def = schema._zod.def;
  doc.write(`if (!(${accessor} instanceof Map)) return INVALID;`);
  generateSizeGate(doc, schema, `${accessor}.size`);
  const outputVar = newVar(ctx);
  const kVar = newVar(ctx);
  const valVar = newVar(ctx);
  doc.write(`const ${outputVar} = new Map();`);
  doc.write(`for (const [${kVar}, ${valVar}] of ${accessor}) {`);
  doc.indented((d) => {
    const keyOutput = generateCheck(d, ctx, def.keyType, kVar);
    const valOutput = generateCheck(d, ctx, def.valueType, valVar);
    d.write(`${outputVar}.set(${keyOutput}, ${valOutput});`);
  });
  doc.write(`}`);
  return outputVar;
}
function generateSetCheck(doc, ctx, schema, accessor) {
  const def = schema._zod.def;
  doc.write(`if (!(${accessor} instanceof Set)) return INVALID;`);
  generateSizeGate(doc, schema, `${accessor}.size`);
  const outputVar = newVar(ctx);
  const valVar = newVar(ctx);
  doc.write(`const ${outputVar} = new Set();`);
  doc.write(`for (const ${valVar} of ${accessor}) {`);
  doc.indented((d) => {
    const valOutput = generateCheck(d, ctx, def.valueType, valVar);
    d.write(`${outputVar}.add(${valOutput});`);
  });
  doc.write(`}`);
  return outputVar;
}
function generateFileCheck(doc, accessor) {
  doc.write(`if (!(${accessor} instanceof File)) return INVALID;`);
  return accessor;
}
function generateTemplateLiteralCheck(doc, ctx, schema, accessor) {
  doc.write(`if (typeof ${accessor} !== "string") return INVALID;`);
  const pattern = schema._zod.pattern;
  if (pattern) {
    const patternConst = addConstant(ctx, pattern);
    doc.write(`${patternConst}.lastIndex = 0;`);
    doc.write(`if (!${patternConst}.test(${accessor})) return INVALID;`);
  }
  return accessor;
}
function generateLazyCheck(doc, ctx, schema, accessor) {
  const def = schema._zod.def;
  const getterConst = addUserConstant(ctx, def.getter);
  const cacheConst = addConstant(ctx, { parser: null });
  doc.write(`if (!${cacheConst}.parser) {`);
  doc.indented((d) => {
    d.write(`const inner = ${getterConst}();`);
    d.write(`${cacheConst}.parser = function(input) {`);
    d.indented((d2) => {
      d2.write(`const result = inner._zod.run({ value: input, issues: [] }, {});`);
      d2.write(`return result.issues.length === 0 ? result.value : INVALID;`);
    });
    d.write(`};`);
  });
  doc.write(`}`);
  const outputVar = newVar(ctx);
  doc.write(`const ${outputVar} = ${cacheConst}.parser(${accessor});`);
  doc.write(`if (${outputVar} === INVALID) return INVALID;`);
  return outputVar;
}
function generatePipeCheck(doc, ctx, schema, accessor) {
  const def = schema._zod.def;
  const inputOutput = generateCheck(doc, ctx, def.in, accessor);
  if (def.transform) {
    if (isAsyncFunction(def.transform)) {
      throw new ZodCompileAsyncError("z.compile: async transforms in pipes are not supported");
    }
    const transformFn = def.transform;
    const helperFn = (value) => {
      const fakePayload = { value, issues: [], addIssue: pushIssue };
      const result = transformFn(value, fakePayload);
      if (result instanceof Promise)
        return INVALID;
      return fakePayload.issues.length === 0 ? result : INVALID;
    };
    const helperConst = addUserConstant(ctx, helperFn);
    const transformedVar = newVar(ctx);
    doc.write(`const ${transformedVar} = ${helperConst}(${inputOutput});`);
    doc.write(`if (${transformedVar} === INVALID) return INVALID;`);
    return generateCheck(doc, ctx, def.out, transformedVar);
  } else {
    return generateCheck(doc, ctx, def.out, inputOutput);
  }
}
function isAsyncFunction(fn) {
  return typeof fn === "function" && (fn.constructor.name === "AsyncFunction" || fn[Symbol.toStringTag] === "AsyncFunction");
}
function generateCustomCheck(doc, ctx, schema, accessor) {
  const def = schema._zod.def;
  if (def.fn) {
    if (isAsyncFunction(def.fn)) {
      throw new ZodCompileAsyncError("z.compile: async custom predicates are not supported");
    }
    const fnConst = addUserConstant(ctx, def.fn);
    const throwAsyncConst = addConstant(ctx, throwAsync);
    const resVar = newVar(ctx);
    doc.write(`const ${resVar} = ${fnConst}(${accessor});`);
    doc.write(`if (${resVar} instanceof Promise) ${throwAsyncConst}();`);
    doc.write(`if (!${resVar}) return INVALID;`);
  } else {
    throw new ZodCompileUnsupportedError("custom schema without a predicate function");
  }
  return accessor;
}
function runtimeCatch(innerSchema, catchValue, value) {
  const result = innerSchema._zod.run({ value, issues: [] }, {});
  if (result && typeof result.then === "function")
    return INVALID;
  const r = result;
  if (r.issues.length === 0)
    return r.value;
  return catchValue();
}
function generateCatchCheck(doc, ctx, schema, accessor) {
  const def = schema._zod.def;
  if (!def.catchValue[CONSTANT_CATCH]) {
    throw new ZodCompileUnsupportedError("catch with a callback (only a constant catch value compiles)", false);
  }
  const outputVar = newVar(ctx);
  doc.write(`let ${outputVar} = (() => {`);
  doc.indented((d) => {
    const innerOut = compileChild(d, ctx, def.innerType, accessor);
    d.write(`return ${innerOut};`);
  });
  doc.write(`})();`);
  const innerConst = addConstant(ctx, def.innerType);
  const catchConst = addUserConstant(ctx, def.catchValue);
  const catchHelperConst = addConstant(ctx, runtimeCatch);
  doc.write(`if (${outputVar} === INVALID) {`);
  doc.indented((d) => {
    d.write(`${outputVar} = ${catchHelperConst}(${innerConst}, ${catchConst}, ${accessor});`);
    d.write(`if (${outputVar} === INVALID) return INVALID;`);
  });
  doc.write(`}`);
  return outputVar;
}
function generateTransformCheck(doc, ctx, schema, accessor) {
  const def = schema._zod.def;
  if (def.transform) {
    if (isAsyncFunction(def.transform)) {
      throw new ZodCompileAsyncError("z.compile: async transforms are not supported");
    }
    const transformFn = def.transform;
    const helperFn = (value) => {
      const fakePayload = { value, issues: [], addIssue: pushIssue };
      const result = transformFn(value, fakePayload);
      if (result instanceof Promise)
        return INVALID;
      return fakePayload.issues.length === 0 ? result : INVALID;
    };
    const helperConst = addUserConstant(ctx, helperFn);
    const outputVar = newVar(ctx);
    doc.write(`const ${outputVar} = ${helperConst}(${accessor});`);
    doc.write(`if (${outputVar} === INVALID) return INVALID;`);
    return outputVar;
  }
  return accessor;
}

// tools/compiler/node_modules/zod/v4/core/api.js
function snapshotChecks(def) {
  if (def.checks)
    def.checks = [...def.checks];
  return def;
}
// @__NO_SIDE_EFFECTS__
function _string(Class2, params) {
  return new Class2(snapshotChecks({ type: "string", ...normalizeParams(params) }));
}
// @__NO_SIDE_EFFECTS__
function _coercedString(Class2, params) {
  return new Class2(snapshotChecks({ type: "string", coerce: true, ...normalizeParams(params) }));
}
// @__NO_SIDE_EFFECTS__
function _email(Class2, params) {
  return new Class2({
    type: "string",
    format: "email",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _guid(Class2, params) {
  return new Class2({
    type: "string",
    format: "guid",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _uuid(Class2, params) {
  return new Class2({
    type: "string",
    format: "uuid",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _uuidv4(Class2, params) {
  return new Class2({
    type: "string",
    format: "uuid",
    check: "string_format",
    abort: false,
    version: "v4",
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _uuidv6(Class2, params) {
  return new Class2({
    type: "string",
    format: "uuid",
    check: "string_format",
    abort: false,
    version: "v6",
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _uuidv7(Class2, params) {
  return new Class2({
    type: "string",
    format: "uuid",
    check: "string_format",
    abort: false,
    version: "v7",
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _url(Class2, params) {
  return new Class2({
    type: "string",
    format: "url",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _emoji2(Class2, params) {
  return new Class2({
    type: "string",
    format: "emoji",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _nanoid(Class2, params) {
  return new Class2({
    type: "string",
    format: "nanoid",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _cuid(Class2, params) {
  return new Class2({
    type: "string",
    format: "cuid",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _cuid2(Class2, params) {
  return new Class2({
    type: "string",
    format: "cuid2",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _ulid(Class2, params) {
  return new Class2({
    type: "string",
    format: "ulid",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _xid(Class2, params) {
  return new Class2({
    type: "string",
    format: "xid",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _ksuid(Class2, params) {
  return new Class2({
    type: "string",
    format: "ksuid",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _ipv4(Class2, params) {
  return new Class2({
    type: "string",
    format: "ipv4",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _ipv6(Class2, params) {
  return new Class2({
    type: "string",
    format: "ipv6",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _mac(Class2, params) {
  return new Class2({
    type: "string",
    format: "mac",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _cidrv4(Class2, params) {
  return new Class2({
    type: "string",
    format: "cidrv4",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _cidrv6(Class2, params) {
  return new Class2({
    type: "string",
    format: "cidrv6",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _base64(Class2, params) {
  return new Class2({
    type: "string",
    format: "base64",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _base64url(Class2, params) {
  return new Class2({
    type: "string",
    format: "base64url",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _e164(Class2, params) {
  return new Class2({
    type: "string",
    format: "e164",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _creditCard(Class2, params) {
  return new Class2({
    type: "string",
    format: "credit_card",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _iban(Class2, params) {
  return new Class2({
    type: "string",
    format: "iban",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _jwt(Class2, params) {
  return new Class2({
    type: "string",
    format: "jwt",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
var TimePrecision = {
  Any: null,
  Minute: -1,
  Second: 0,
  Millisecond: 3,
  Microsecond: 6
};
// @__NO_SIDE_EFFECTS__
function _isoDateTime(Class2, params) {
  return new Class2({
    type: "string",
    format: "datetime",
    check: "string_format",
    offset: false,
    local: false,
    precision: null,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _isoDate(Class2, params) {
  return new Class2({
    type: "string",
    format: "date",
    check: "string_format",
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _isoTime(Class2, params) {
  return new Class2({
    type: "string",
    format: "time",
    check: "string_format",
    precision: null,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _isoDuration(Class2, params) {
  return new Class2({
    type: "string",
    format: "duration",
    check: "string_format",
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _number(Class2, params) {
  return new Class2(snapshotChecks({ type: "number", checks: [], ...normalizeParams(params) }));
}
// @__NO_SIDE_EFFECTS__
function _coercedNumber(Class2, params) {
  return new Class2(snapshotChecks({ type: "number", coerce: true, checks: [], ...normalizeParams(params) }));
}
// @__NO_SIDE_EFFECTS__
function _int(Class2, params) {
  return new Class2({
    type: "number",
    check: "number_format",
    abort: false,
    format: "safeint",
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _float32(Class2, params) {
  return new Class2({
    type: "number",
    check: "number_format",
    abort: false,
    format: "float32",
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _float64(Class2, params) {
  return new Class2({
    type: "number",
    check: "number_format",
    abort: false,
    format: "float64",
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _int32(Class2, params) {
  return new Class2({
    type: "number",
    check: "number_format",
    abort: false,
    format: "int32",
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _uint32(Class2, params) {
  return new Class2({
    type: "number",
    check: "number_format",
    abort: false,
    format: "uint32",
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _boolean(Class2, params) {
  return new Class2({
    type: "boolean",
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _coercedBoolean(Class2, params) {
  return new Class2({
    type: "boolean",
    coerce: true,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _bigint(Class2, params) {
  return new Class2({
    type: "bigint",
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _coercedBigint(Class2, params) {
  return new Class2({
    type: "bigint",
    coerce: true,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _int64(Class2, params) {
  return new Class2({
    type: "bigint",
    check: "bigint_format",
    abort: false,
    format: "int64",
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _uint64(Class2, params) {
  return new Class2({
    type: "bigint",
    check: "bigint_format",
    abort: false,
    format: "uint64",
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _symbol(Class2, params) {
  return new Class2({
    type: "symbol",
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _undefined2(Class2, params) {
  return new Class2({
    type: "undefined",
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _null2(Class2, params) {
  return new Class2({
    type: "null",
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _any(Class2) {
  return new Class2({
    type: "any"
  });
}
// @__NO_SIDE_EFFECTS__
function _unknown(Class2) {
  return new Class2({
    type: "unknown"
  });
}
// @__NO_SIDE_EFFECTS__
function _never(Class2, params) {
  return new Class2({
    type: "never",
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _void(Class2, params) {
  return new Class2({
    type: "void",
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _date(Class2, params) {
  return new Class2({
    type: "date",
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _coercedDate(Class2, params) {
  return new Class2({
    type: "date",
    coerce: true,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _nan(Class2, params) {
  return new Class2({
    type: "nan",
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _lt(value, params) {
  return new $ZodCheckLessThan({
    check: "less_than",
    ...normalizeParams(params),
    value,
    inclusive: false
  });
}
// @__NO_SIDE_EFFECTS__
function _lte(value, params) {
  return new $ZodCheckLessThan({
    check: "less_than",
    ...normalizeParams(params),
    value,
    inclusive: true
  });
}
// @__NO_SIDE_EFFECTS__
function _gt(value, params) {
  return new $ZodCheckGreaterThan({
    check: "greater_than",
    ...normalizeParams(params),
    value,
    inclusive: false
  });
}
// @__NO_SIDE_EFFECTS__
function _gte(value, params) {
  return new $ZodCheckGreaterThan({
    check: "greater_than",
    ...normalizeParams(params),
    value,
    inclusive: true
  });
}
// @__NO_SIDE_EFFECTS__
function _positive(params) {
  return /* @__PURE__ */ _gt(0, params);
}
// @__NO_SIDE_EFFECTS__
function _negative(params) {
  return /* @__PURE__ */ _lt(0, params);
}
// @__NO_SIDE_EFFECTS__
function _nonpositive(params) {
  return /* @__PURE__ */ _lte(0, params);
}
// @__NO_SIDE_EFFECTS__
function _nonnegative(params) {
  return /* @__PURE__ */ _gte(0, params);
}
// @__NO_SIDE_EFFECTS__
function _multipleOf(value, params) {
  return new $ZodCheckMultipleOf({
    check: "multiple_of",
    ...normalizeParams(params),
    value
  });
}
// @__NO_SIDE_EFFECTS__
function _maxSize(maximum, params) {
  return new $ZodCheckMaxSize({
    check: "max_size",
    ...normalizeParams(params),
    maximum
  });
}
// @__NO_SIDE_EFFECTS__
function _minSize(minimum, params) {
  return new $ZodCheckMinSize({
    check: "min_size",
    ...normalizeParams(params),
    minimum
  });
}
// @__NO_SIDE_EFFECTS__
function _size(size, params) {
  return new $ZodCheckSizeEquals({
    check: "size_equals",
    ...normalizeParams(params),
    size
  });
}
// @__NO_SIDE_EFFECTS__
function _maxLength(maximum, params) {
  const ch = new $ZodCheckMaxLength({
    check: "max_length",
    ...normalizeParams(params),
    maximum
  });
  return ch;
}
// @__NO_SIDE_EFFECTS__
function _minLength(minimum, params) {
  return new $ZodCheckMinLength({
    check: "min_length",
    ...normalizeParams(params),
    minimum
  });
}
// @__NO_SIDE_EFFECTS__
function _length(length, params) {
  return new $ZodCheckLengthEquals({
    check: "length_equals",
    ...normalizeParams(params),
    length
  });
}
// @__NO_SIDE_EFFECTS__
function _regex(pattern, params) {
  return new $ZodCheckRegex({
    check: "string_format",
    format: "regex",
    ...normalizeParams(params),
    pattern
  });
}
// @__NO_SIDE_EFFECTS__
function _lowercase(params) {
  return new $ZodCheckLowerCase({
    check: "string_format",
    format: "lowercase",
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _uppercase(params) {
  return new $ZodCheckUpperCase({
    check: "string_format",
    format: "uppercase",
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _includes(includes, params) {
  return new $ZodCheckIncludes({
    check: "string_format",
    format: "includes",
    ...normalizeParams(params),
    includes
  });
}
// @__NO_SIDE_EFFECTS__
function _startsWith(prefix, params) {
  return new $ZodCheckStartsWith({
    check: "string_format",
    format: "starts_with",
    ...normalizeParams(params),
    prefix
  });
}
// @__NO_SIDE_EFFECTS__
function _endsWith(suffix, params) {
  return new $ZodCheckEndsWith({
    check: "string_format",
    format: "ends_with",
    ...normalizeParams(params),
    suffix
  });
}
// @__NO_SIDE_EFFECTS__
function _property(property, schema, params) {
  return new $ZodCheckProperty({
    check: "property",
    property,
    schema,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _properties(shape, params) {
  return new $ZodCheckProperties({
    check: "properties",
    shape,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _mime(types, params) {
  return new $ZodCheckMimeType({
    check: "mime_type",
    mime: types,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _overwrite(tx) {
  return new $ZodCheckOverwrite({
    check: "overwrite",
    tx
  });
}
// @__NO_SIDE_EFFECTS__
function _normalize(form) {
  return /* @__PURE__ */ _overwrite((input2) => input2.normalize(form));
}
// @__NO_SIDE_EFFECTS__
function _trim() {
  return /* @__PURE__ */ _overwrite((input2) => input2.trim());
}
// @__NO_SIDE_EFFECTS__
function _toLowerCase() {
  return /* @__PURE__ */ _overwrite((input2) => input2.toLowerCase());
}
// @__NO_SIDE_EFFECTS__
function _toUpperCase() {
  return /* @__PURE__ */ _overwrite((input2) => input2.toUpperCase());
}
// @__NO_SIDE_EFFECTS__
function _slugify() {
  return /* @__PURE__ */ _overwrite((input2) => slugify(input2));
}
// @__NO_SIDE_EFFECTS__
function _array(Class2, element, params) {
  return new Class2({
    type: "array",
    element,
    // get element() {
    //   return element;
    // },
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _union(Class2, options, params) {
  return new Class2({
    type: "union",
    options,
    ...normalizeParams(params)
  });
}
function _xor(Class2, options, params) {
  return new Class2({
    type: "union",
    options,
    inclusive: false,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _discriminatedUnion(Class2, discriminator, options, params) {
  return new Class2({
    type: "union",
    options,
    discriminator,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _intersection(Class2, left, right) {
  return new Class2({
    type: "intersection",
    left,
    right
  });
}
// @__NO_SIDE_EFFECTS__
function _tuple(Class2, items, _paramsOrRest, _params) {
  const hasRest = _paramsOrRest instanceof $ZodType;
  const params = hasRest ? _params : _paramsOrRest;
  const rest = hasRest ? _paramsOrRest : null;
  return new Class2({
    type: "tuple",
    items,
    rest,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _record(Class2, keyType, valueType, params) {
  return new Class2({
    type: "record",
    keyType,
    valueType,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _map(Class2, keyType, valueType, params) {
  return new Class2({
    type: "map",
    keyType,
    valueType,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _set(Class2, valueType, params) {
  return new Class2({
    type: "set",
    valueType,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _enum(Class2, values, params) {
  const entries = Array.isArray(values) ? Object.fromEntries(values.map((v) => [v, v])) : values;
  return new Class2({
    type: "enum",
    entries,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _nativeEnum(Class2, entries, params) {
  return new Class2({
    type: "enum",
    entries,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _literal(Class2, value, params) {
  return new Class2({
    type: "literal",
    values: Array.isArray(value) ? value : [value],
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _file(Class2, params) {
  return new Class2({
    type: "file",
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _transform(Class2, fn) {
  return new Class2({
    type: "transform",
    transform: fn
  });
}
// @__NO_SIDE_EFFECTS__
function _optional(Class2, innerType) {
  return new Class2({
    type: "optional",
    innerType
  });
}
// @__NO_SIDE_EFFECTS__
function _nullable(Class2, innerType) {
  return new Class2({
    type: "nullable",
    innerType
  });
}
// @__NO_SIDE_EFFECTS__
function _default(Class2, innerType, defaultValue) {
  return new Class2({
    type: "default",
    innerType,
    get defaultValue() {
      return typeof defaultValue === "function" ? defaultValue() : shallowClone(defaultValue);
    }
  });
}
// @__NO_SIDE_EFFECTS__
function _nonoptional(Class2, innerType, params) {
  return new Class2({
    type: "nonoptional",
    innerType,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _success(Class2, innerType) {
  return new Class2({
    type: "success",
    innerType
  });
}
// @__NO_SIDE_EFFECTS__
function _catch(Class2, innerType, catchValue) {
  return new Class2({
    type: "catch",
    innerType,
    catchValue: typeof catchValue === "function" ? catchValue : constantCatch(catchValue)
  });
}
// @__NO_SIDE_EFFECTS__
function _pipe(Class2, in_, out) {
  return new Class2({
    type: "pipe",
    in: in_,
    out
  });
}
// @__NO_SIDE_EFFECTS__
function _readonly(Class2, innerType) {
  return new Class2({
    type: "readonly",
    innerType
  });
}
// @__NO_SIDE_EFFECTS__
function _templateLiteral(Class2, parts, params) {
  return new Class2({
    type: "template_literal",
    parts,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _lazy(Class2, getter) {
  return new Class2({
    type: "lazy",
    getter
  });
}
// @__NO_SIDE_EFFECTS__
function _promise(Class2, innerType) {
  return new Class2({
    type: "promise",
    innerType
  });
}
// @__NO_SIDE_EFFECTS__
function _custom(Class2, fn, _params) {
  const norm = normalizeParams(_params);
  norm.abort ?? (norm.abort = true);
  const schema = new Class2({
    type: "custom",
    check: "custom",
    fn,
    ...norm
  });
  return schema;
}
// @__NO_SIDE_EFFECTS__
function _refine(Class2, fn, _params) {
  const schema = new Class2({
    type: "custom",
    check: "custom",
    fn,
    ...normalizeParams(_params)
  });
  return schema;
}
// @__NO_SIDE_EFFECTS__
function _superRefine(fn, params) {
  const ch = /* @__PURE__ */ _check((payload) => {
    payload.addIssue = (issue2) => {
      if (typeof issue2 === "string") {
        payload.issues.push(issue(issue2, payload.value, ch._zod.def));
      } else {
        const _issue = issue2;
        if (_issue.fatal)
          _issue.continue = false;
        _issue.code ?? (_issue.code = "custom");
        if (!("input" in _issue))
          _issue.input = payload.value;
        _issue.inst ?? (_issue.inst = ch);
        _issue.continue ?? (_issue.continue = !ch._zod.def.abort);
        payload.issues.push(issue(_issue));
      }
    };
    return fn(payload.value, payload);
  }, params);
  return ch;
}
// @__NO_SIDE_EFFECTS__
function _check(fn, params) {
  const ch = new $ZodCheck({
    check: "custom",
    ...normalizeParams(params)
  });
  ch._zod.check = fn;
  return ch;
}
// @__NO_SIDE_EFFECTS__
function describe(description) {
  const ch = new $ZodCheck({ check: "describe" });
  ch._zod.onattach = [
    (inst) => {
      const existing = globalRegistry.get(inst) ?? {};
      globalRegistry.add(inst, { ...existing, description });
    }
  ];
  ch._zod.check = () => {
  };
  return ch;
}
// @__NO_SIDE_EFFECTS__
function meta(metadata) {
  const ch = new $ZodCheck({ check: "meta" });
  ch._zod.onattach = [
    (inst) => {
      const existing = globalRegistry.get(inst) ?? {};
      globalRegistry.add(inst, { ...existing, ...metadata });
    }
  ];
  ch._zod.check = () => {
  };
  return ch;
}
// @__NO_SIDE_EFFECTS__
function _stringbool(Classes, _params) {
  const params = normalizeParams(_params);
  let truthyArray = params.truthy ?? ["true", "1", "yes", "on", "y", "enabled"];
  let falsyArray = params.falsy ?? ["false", "0", "no", "off", "n", "disabled"];
  if (params.case !== "sensitive") {
    truthyArray = truthyArray.map((v) => typeof v === "string" ? v.toLowerCase() : v);
    falsyArray = falsyArray.map((v) => typeof v === "string" ? v.toLowerCase() : v);
  }
  const truthySet = new Set(truthyArray);
  const falsySet = new Set(falsyArray);
  const _Codec = Classes.Codec ?? $ZodCodec;
  const _Boolean = Classes.Boolean ?? $ZodBoolean;
  const _String = Classes.String ?? $ZodString;
  const stringSchema = new _String({ type: "string", error: params.error });
  const booleanSchema = new _Boolean({ type: "boolean", error: params.error });
  const codec2 = new _Codec({
    type: "pipe",
    in: stringSchema,
    out: booleanSchema,
    transform: ((input2, payload) => {
      let data = input2;
      if (params.case !== "sensitive")
        data = data.toLowerCase();
      if (truthySet.has(data)) {
        return true;
      } else if (falsySet.has(data)) {
        return false;
      } else {
        payload.issues.push({
          code: "invalid_value",
          expected: "stringbool",
          values: [...truthySet, ...falsySet],
          input: payload.value,
          inst: codec2,
          continue: false
        });
        return {};
      }
    }),
    reverseTransform: ((input2, _payload) => {
      if (input2 === true) {
        return truthyArray[0] || "true";
      } else {
        return falsyArray[0] || "false";
      }
    }),
    error: params.error
  });
  codec2._zod.bag.truthy = truthyArray;
  codec2._zod.bag.falsy = falsyArray;
  codec2._zod.bag.case = params.case ?? "insensitive";
  return codec2;
}
// @__NO_SIDE_EFFECTS__
function _stringFormat(Class2, format, fnOrRegex, _params = {}) {
  const params = normalizeParams(_params);
  const def = {
    check: "string_format",
    type: "string",
    format,
    fn: typeof fnOrRegex === "function" ? fnOrRegex : (val) => fnOrRegex.test(val),
    ...params
  };
  if (fnOrRegex instanceof RegExp) {
    def.pattern = fnOrRegex;
  }
  const inst = new Class2(def);
  return inst;
}

// tools/compiler/node_modules/zod/v4/core/to-json-schema.js
function assignProps(target, ...sources) {
  for (const source of sources) {
    for (const key of Reflect.ownKeys(source)) {
      if (Object.prototype.propertyIsEnumerable.call(source, key)) {
        assignProp(target, key, source[key]);
      }
    }
  }
  return target;
}
function initializeContext(params) {
  let target = params?.target ?? "draft-2020-12";
  if (target === "draft-4")
    target = "draft-04";
  if (target === "draft-7")
    target = "draft-07";
  return {
    processors: params.processors ?? {},
    metadataRegistry: params?.metadata ?? globalRegistry,
    target,
    unrepresentable: params?.unrepresentable ?? "throw",
    override: params?.override ?? (() => {
    }),
    io: params?.io ?? "output",
    counter: 0,
    seen: /* @__PURE__ */ new Map(),
    sharedDefsExtractedFor: void 0,
    sharedEmitDoneFor: void 0,
    cycles: params?.cycles ?? "ref",
    reused: params?.reused ?? "inline",
    intersections: [],
    deferred: [],
    external: params?.external ?? void 0
  };
}
function handleUnrepresentable(schema, ctx, json2, params, message) {
  const result = typeof ctx.unrepresentable === "function" ? ctx.unrepresentable({ zodSchema: schema, path: params.path, message }) : ctx.unrepresentable;
  if (result === "any")
    return false;
  if (result === void 0 || result === "throw")
    throw new Error(message);
  Object.assign(json2, result);
  return true;
}
function processSchema(schema, ctx, _params = { path: [], schemaPath: [] }) {
  var _a3;
  const def = schema._zod.def;
  const seen = ctx.seen.get(schema);
  if (seen) {
    seen.count++;
    const isCycle = _params.schemaPath.includes(schema);
    if (isCycle) {
      seen.cycle = _params.path;
    }
    return seen.schema;
  }
  const result = { schema: {}, count: 1, cycle: void 0, path: _params.path };
  ctx.seen.set(schema, result);
  ctx.sharedDefsExtractedFor = void 0;
  ctx.sharedEmitDoneFor = void 0;
  const overrideSchema = schema._zod.toJSONSchema?.();
  if (overrideSchema) {
    result.schema = overrideSchema;
  } else {
    const params = {
      ..._params,
      schemaPath: [..._params.schemaPath, schema],
      path: _params.path
    };
    if (schema._zod.processJSONSchema) {
      schema._zod.processJSONSchema(ctx, result.schema, params);
    } else {
      const _json = result.schema;
      const processor = ctx.processors[def.type];
      if (!processor) {
        throw new Error(`[toJSONSchema]: Non-representable type encountered: ${def.type}`);
      }
      processor(schema, ctx, _json, params);
    }
    const parent = schema._zod.parent;
    if (parent) {
      if (!result.ref)
        result.ref = parent;
      processSchema(parent, ctx, params);
      ctx.seen.get(parent).isParent = true;
    }
  }
  const meta3 = ctx.metadataRegistry.get(schema);
  if (meta3)
    assignProps(result.schema, meta3);
  if (ctx.io === "input" && isTransforming(schema)) {
    delete result.schema.examples;
    delete result.schema.default;
  }
  if (ctx.io === "input" && "_prefault" in result.schema)
    (_a3 = result.schema).default ?? (_a3.default = result.schema._prefault);
  delete result.schema._prefault;
  const _result = ctx.seen.get(schema);
  return _result.schema;
}
function encodeJSONPointerSegment(segment) {
  return segment.replace(/~/g, "~0").replace(/\//g, "~1");
}
function extractDefs(ctx, schema) {
  const root = ctx.seen.get(schema);
  if (!root)
    throw new Error("Unprocessed schema. This is a bug in Zod.");
  if (ctx.external && ctx.sharedDefsExtractedFor === ctx.external)
    return;
  const idToSchema = /* @__PURE__ */ new Map();
  for (const entry of ctx.seen.entries()) {
    const id = ctx.metadataRegistry.get(entry[0])?.id;
    if (id) {
      const existing = idToSchema.get(id);
      if (existing && existing !== entry[0]) {
        throw new Error(`Duplicate schema id "${id}" detected during JSON Schema conversion. Two different schemas cannot share the same id when converted together.`);
      }
      idToSchema.set(id, entry[0]);
    }
  }
  const makeURI = (entry) => {
    const defsSegment = ctx.target === "draft-2020-12" ? "$defs" : "definitions";
    if (ctx.external) {
      const externalId = ctx.external.registry.get(entry[0])?.id;
      const uriGenerator = ctx.external.uri ?? ((id2) => id2);
      if (externalId) {
        return { ref: uriGenerator(externalId) };
      }
      const id = entry[1].defId ?? entry[1].schema.id ?? `schema${ctx.counter++}`;
      entry[1].defId = id;
      return { defId: id, ref: `${uriGenerator("__shared")}#/${defsSegment}/${encodeJSONPointerSegment(id)}` };
    }
    const uriPrefix = `#`;
    const defUriPrefix = `${uriPrefix}/${defsSegment}/`;
    if (entry[1] === root && !entry[1].schema.id) {
      return { ref: uriPrefix };
    }
    const defId = entry[1].schema.id ?? `__schema${ctx.counter++}`;
    return { defId, ref: defUriPrefix + encodeJSONPointerSegment(defId) };
  };
  const extractToDef = (entry) => {
    if (entry[1].schema.$ref) {
      return;
    }
    const seen = entry[1];
    const { ref, defId } = makeURI(entry);
    seen.def = { ...seen.schema };
    if (defId)
      seen.defId = defId;
    const schema2 = seen.schema;
    for (const key in schema2) {
      delete schema2[key];
    }
    schema2.$ref = ref;
  };
  if (ctx.cycles === "throw") {
    for (const entry of ctx.seen.entries()) {
      const seen = entry[1];
      if (seen.cycle) {
        throw new Error(`Cycle detected: #/${seen.cycle?.join("/")}/<root>

Set the \`cycles\` parameter to \`"ref"\` to resolve cyclical schemas with defs.`);
      }
    }
  }
  for (const entry of ctx.seen.entries()) {
    const seen = entry[1];
    if (schema === entry[0]) {
      extractToDef(entry);
      continue;
    }
    if (ctx.external) {
      const ext = ctx.external.registry.get(entry[0])?.id;
      if (schema !== entry[0] && ext) {
        extractToDef(entry);
        continue;
      }
    }
    const id = ctx.metadataRegistry.get(entry[0])?.id;
    if (id) {
      extractToDef(entry);
      continue;
    }
    if (seen.cycle) {
      extractToDef(entry);
      continue;
    }
    if (seen.count > 1) {
      if (ctx.reused === "ref") {
        extractToDef(entry);
      }
    }
  }
  if (ctx.external)
    ctx.sharedDefsExtractedFor = ctx.external;
}
function compactTypeUnion(schema) {
  const options = schema.anyOf;
  if (!Array.isArray(options) || options.length === 0 || schema.type !== void 0)
    return;
  const types = [];
  for (const option of options) {
    if (!option || typeof option !== "object")
      return;
    compactTypeUnion(option);
    const keys = Object.keys(option);
    if (keys.length !== 1 || keys[0] !== "type")
      return;
    const type = option.type;
    for (const member of Array.isArray(type) ? type : [type]) {
      if (typeof member !== "string")
        return;
      if (!types.includes(member))
        types.push(member);
    }
  }
  delete schema.anyOf;
  schema.type = types.length === 1 ? types[0] : types;
}
var FOLDABLE_KEYS = /* @__PURE__ */ new Set(["type", "properties", "required", "additionalProperties"]);
var UNION_KEYS = ["oneOf", "anyOf"];
function undeclaredConstraint(member) {
  const extra = member.additionalProperties;
  if (extra === void 0 || extra === false || typeof extra !== "object" || extra === null)
    return null;
  return Object.keys(extra).length ? extra : null;
}
function foldObjects(members2) {
  const objects = [];
  for (const member of members2) {
    if (typeof member !== "object" || member.type !== "object")
      return null;
    for (const key in member) {
      if (!FOLDABLE_KEYS.has(key))
        return null;
    }
    objects.push(member);
  }
  const properties = {};
  const required2 = /* @__PURE__ */ new Set();
  for (const object2 of objects) {
    for (const key in object2.properties) {
      if (Object.prototype.hasOwnProperty.call(properties, key))
        continue;
      const parts = [];
      for (const other of objects) {
        const part = other.properties?.[key] ?? undeclaredConstraint(other);
        if (part === null || part === void 0)
          continue;
        if (!parts.some((seen) => JSON.stringify(seen) === JSON.stringify(part)))
          parts.push(part);
      }
      const merged = parts.length === 1 ? parts[0] : foldObjects(parts) ?? { allOf: parts };
      assignProp(properties, key, merged);
    }
    for (const key of object2.required ?? [])
      required2.add(key);
  }
  const folded = { type: "object", properties };
  if (required2.size)
    folded.required = [...required2];
  if (objects.every((object2) => object2.additionalProperties === false)) {
    folded.additionalProperties = false;
  } else {
    const constraints = [];
    for (const object2 of objects) {
      const constraint = undeclaredConstraint(object2);
      if (constraint && !constraints.some((seen) => JSON.stringify(seen) === JSON.stringify(constraint)))
        constraints.push(constraint);
    }
    if (constraints.length === 1)
      folded.additionalProperties = constraints[0];
    else if (constraints.length > 1)
      folded.additionalProperties = { allOf: constraints };
  }
  return folded;
}
function foldIntersection(json2) {
  const allOf = json2.allOf;
  if (!Array.isArray(allOf) || allOf.length < 2)
    return;
  for (const key of FOLDABLE_KEYS)
    if (key in json2)
      return;
  const unions = allOf.filter((m) => UNION_KEYS.some((k) => Array.isArray(m[k])));
  let folded = null;
  if (!unions.length) {
    folded = foldObjects(allOf);
  } else {
    const union2 = unions[0];
    const keyword = UNION_KEYS.find((k) => Array.isArray(union2[k]));
    if (Object.keys(union2).length !== 1)
      return;
    const rest = allOf.filter((m) => m !== union2);
    const branches = union2[keyword].map((branch) => foldObjects([...rest, branch]));
    if (branches.some((b) => !b))
      return;
    folded = { [keyword]: branches };
  }
  if (!folded)
    return;
  delete json2.allOf;
  assignProps(json2, folded);
}
function finalize(ctx, schema) {
  const root = ctx.seen.get(schema);
  if (!root)
    throw new Error("Unprocessed schema. This is a bug in Zod.");
  const flattenRef = (zodSchema) => {
    const seen = ctx.seen.get(zodSchema);
    if (seen.ref === null)
      return;
    const schema2 = seen.def ?? seen.schema;
    const _cached = { ...schema2 };
    const ref = seen.ref;
    seen.ref = null;
    if (ref) {
      flattenRef(ref);
      const refSeen = ctx.seen.get(ref);
      const refSchema = refSeen.schema;
      if (refSchema.$ref && (ctx.target === "draft-07" || ctx.target === "draft-04" || ctx.target === "openapi-3.0")) {
        schema2.allOf = schema2.allOf ?? [];
        schema2.allOf.push(refSchema);
      } else {
        assignProps(schema2, refSchema);
      }
      assignProps(schema2, _cached);
      const isParentRef = zodSchema._zod.parent === ref;
      if (isParentRef) {
        for (const key in schema2) {
          if (key === "$ref" || key === "allOf")
            continue;
          if (!(key in _cached)) {
            delete schema2[key];
          }
        }
      }
      if (refSchema.$ref && refSeen.def) {
        for (const key in schema2) {
          if (key === "$ref" || key === "allOf")
            continue;
          if (key in refSeen.def && JSON.stringify(schema2[key]) === JSON.stringify(refSeen.def[key])) {
            delete schema2[key];
          }
        }
      }
    }
    const parent = zodSchema._zod.parent;
    if (parent && parent !== ref) {
      flattenRef(parent);
      const parentSeen = ctx.seen.get(parent);
      if (parentSeen?.schema.$ref) {
        schema2.$ref = parentSeen.schema.$ref;
        if (parentSeen.def) {
          for (const key in schema2) {
            if (key === "$ref" || key === "allOf")
              continue;
            if (key in parentSeen.def && JSON.stringify(schema2[key]) === JSON.stringify(parentSeen.def[key])) {
              delete schema2[key];
            }
          }
        }
      }
    }
    ctx.override({
      zodSchema,
      jsonSchema: schema2,
      path: seen.path ?? []
    });
  };
  if (!ctx.external || ctx.sharedEmitDoneFor !== ctx.external) {
    for (const entry of [...ctx.seen.entries()].reverse()) {
      flattenRef(entry[0]);
    }
    if (ctx.target !== "openapi-3.0") {
      for (const entry of ctx.seen.entries()) {
        compactTypeUnion(entry[1].def ?? entry[1].schema);
      }
    }
    for (const rewrite of ctx.deferred)
      rewrite();
    if (ctx.intersections.length) {
      const carriers = /* @__PURE__ */ new Map();
      for (const seen of ctx.seen.values()) {
        for (const json2 of [seen.schema, seen.def]) {
          const allOf = json2?.allOf;
          if (!Array.isArray(allOf))
            continue;
          const existing = carriers.get(allOf);
          if (existing)
            existing.push(json2);
          else
            carriers.set(allOf, [json2]);
        }
      }
      for (const allOf of ctx.intersections) {
        for (const json2 of carriers.get(allOf) ?? [])
          foldIntersection(json2);
      }
    }
  }
  const result = {};
  if (ctx.target === "draft-2020-12") {
    result.$schema = "https://json-schema.org/draft/2020-12/schema";
  } else if (ctx.target === "draft-07") {
    result.$schema = "http://json-schema.org/draft-07/schema#";
  } else if (ctx.target === "draft-04") {
    result.$schema = "http://json-schema.org/draft-04/schema#";
  } else if (ctx.target === "openapi-3.0") {
  } else {
  }
  if (ctx.external?.uri) {
    const id = ctx.external.registry.get(schema)?.id;
    if (!id)
      throw new Error("Schema is missing an `id` property");
    result.$id = ctx.external.uri(id);
  }
  assignProps(result, root.defId ? root.schema : root.def ?? root.schema);
  const rootMetaId = ctx.metadataRegistry.get(schema)?.id;
  if (rootMetaId !== void 0 && result.id === rootMetaId)
    delete result.id;
  const defs = ctx.external?.defs ?? {};
  if (!ctx.external || ctx.sharedEmitDoneFor !== ctx.external) {
    for (const entry of ctx.seen.entries()) {
      const seen = entry[1];
      if (seen.def && seen.defId) {
        if (seen.def.id === seen.defId)
          delete seen.def.id;
        assignProp(defs, seen.defId, seen.def);
      }
    }
  }
  if (ctx.external)
    ctx.sharedEmitDoneFor = ctx.external;
  if (ctx.external) {
  } else {
    if (Object.keys(defs).length > 0) {
      if (ctx.target === "draft-2020-12") {
        result.$defs = defs;
      } else {
        result.definitions = defs;
      }
    }
  }
  try {
    const finalized = JSON.parse(JSON.stringify(result));
    Object.defineProperty(finalized, "~standard", {
      value: {
        ...schema["~standard"],
        jsonSchema: {
          input: createStandardJSONSchemaMethod(schema, "input", ctx.processors),
          output: createStandardJSONSchemaMethod(schema, "output", ctx.processors)
        }
      },
      enumerable: false,
      writable: false
    });
    return finalized;
  } catch (_err) {
    throw new Error("Error converting schema to JSON.");
  }
}
function isTransforming(_schema, _ctx) {
  const ctx = _ctx ?? { seen: /* @__PURE__ */ new Set() };
  if (ctx.seen.has(_schema))
    return false;
  ctx.seen.add(_schema);
  const def = _schema._zod.def;
  if (def.type === "transform")
    return true;
  if (def.type === "array")
    return isTransforming(def.element, ctx);
  if (def.type === "set")
    return isTransforming(def.valueType, ctx);
  if (def.type === "lazy")
    return isTransforming(def.getter(), ctx);
  if (def.type === "promise" || def.type === "optional" || def.type === "nonoptional" || def.type === "nullable" || def.type === "readonly" || def.type === "default" || def.type === "prefault" || def.type === "catch") {
    return isTransforming(def.innerType, ctx);
  }
  if (def.type === "intersection") {
    return isTransforming(def.left, ctx) || isTransforming(def.right, ctx);
  }
  if (def.type === "record" || def.type === "map") {
    return isTransforming(def.keyType, ctx) || isTransforming(def.valueType, ctx);
  }
  if (def.type === "pipe") {
    if (_schema._zod.traits.has("$ZodCodec"))
      return true;
    return isTransforming(def.in, ctx) || isTransforming(def.out, ctx);
  }
  if (def.type === "object") {
    for (const key in def.shape) {
      if (isTransforming(def.shape[key], ctx))
        return true;
    }
    return false;
  }
  if (def.type === "union") {
    for (const option of def.options) {
      if (isTransforming(option, ctx))
        return true;
    }
    return false;
  }
  if (def.type === "tuple") {
    for (const item of def.items) {
      if (isTransforming(item, ctx))
        return true;
    }
    if (def.rest && isTransforming(def.rest, ctx))
      return true;
    return false;
  }
  return false;
}
var createToJSONSchemaMethod = (schema, processors = {}) => (params) => {
  const ctx = initializeContext({ ...params, processors });
  processSchema(schema, ctx);
  extractDefs(ctx, schema);
  return finalize(ctx, schema);
};
var createStandardJSONSchemaMethod = (schema, io, processors = {}) => (params) => {
  const { libraryOptions, target } = params ?? {};
  const ctx = initializeContext({ ...libraryOptions ?? {}, target, io, processors });
  processSchema(schema, ctx);
  extractDefs(ctx, schema);
  return finalize(ctx, schema);
};

// tools/compiler/node_modules/zod/v4/core/json-schema-processors.js
var narrowMin = (agg, key, value) => {
  if (agg[key] === void 0 || value > agg[key])
    agg[key] = value;
};
var narrowMax = (agg, key, value) => {
  if (agg[key] === void 0 || value < agg[key])
    agg[key] = value;
};
var narrowBoth = (agg, value) => {
  narrowMin(agg, "minimum", value);
  narrowMax(agg, "maximum", value);
};
var addDivisor = (agg, value) => {
  agg.multipleOf ?? (agg.multipleOf = []);
  if (!agg.multipleOf.includes(value))
    agg.multipleOf.push(value);
};
var addPattern = (agg, pattern) => {
  agg.patterns ?? (agg.patterns = /* @__PURE__ */ new Set());
  agg.patterns.add(pattern);
};
var intersectMime = (agg, mime) => {
  agg.mime = agg.mime ? agg.mime.filter((m) => mime.includes(m)) : [...mime];
};
var setFormat = (agg, format) => {
  agg.format = format;
  if (format.includes("int"))
    agg.isInt = true;
};
var minContributor = (agg, def) => narrowMin(agg, "minimum", def.minimum);
var maxContributor = (agg, def) => narrowMax(agg, "maximum", def.maximum);
var formatContributor = (ranges) => (agg, def) => {
  setFormat(agg, def.format);
  const [minimum, maximum] = ranges[def.format];
  narrowMin(agg, "minimum", minimum);
  narrowMax(agg, "maximum", maximum);
};
var contributors = {
  greater_than: (agg, def) => narrowMin(agg, def.inclusive ? "minimum" : "exclusiveMinimum", def.value),
  less_than: (agg, def) => narrowMax(agg, def.inclusive ? "maximum" : "exclusiveMaximum", def.value),
  multiple_of: (agg, def) => addDivisor(agg, def.value),
  number_format: formatContributor(NUMBER_FORMAT_RANGES),
  bigint_format: formatContributor(BIGINT_FORMAT_RANGES),
  min_length: minContributor,
  max_length: maxContributor,
  length_equals: (agg, def) => narrowBoth(agg, def.length),
  min_size: minContributor,
  max_size: maxContributor,
  size_equals: (agg, def) => narrowBoth(agg, def.size),
  string_format: (agg, def) => {
    setFormat(agg, def.format);
    if (def.pattern)
      addPattern(agg, def.pattern);
    if (def.format === "base64" || def.format === "base64url")
      agg.contentEncoding = def.format;
    if (def.local || def.precision === -1)
      agg.laxFormat = true;
  },
  mime_type: (agg, def) => intersectMime(agg, def.mime)
};
function aggregateChecks(schema) {
  const agg = {};
  const def = schema._zod.def;
  const list = schema._zod.traits.has("$ZodCheck") ? [schema, ...def.checks ?? []] : def.checks ?? [];
  for (const ch of list)
    contributors[ch._zod.def.check]?.(agg, ch._zod.def);
  const bag = schema._zod.bag;
  if (bag.minimum !== void 0)
    narrowMin(agg, "minimum", bag.minimum);
  if (bag.exclusiveMinimum !== void 0)
    narrowMin(agg, "exclusiveMinimum", bag.exclusiveMinimum);
  if (bag.maximum !== void 0)
    narrowMax(agg, "maximum", bag.maximum);
  if (bag.exclusiveMaximum !== void 0)
    narrowMax(agg, "exclusiveMaximum", bag.exclusiveMaximum);
  if (bag.multipleOf !== void 0)
    addDivisor(agg, bag.multipleOf);
  if (bag.format !== void 0) {
    agg.format ?? (agg.format = bag.format);
    if (bag.format.includes("int"))
      agg.isInt = true;
  }
  if (bag.mime)
    intersectMime(agg, bag.mime);
  for (const pattern of bag.patterns ?? [])
    addPattern(agg, pattern);
  return agg;
}
var formatMap = {
  guid: "uuid",
  url: "uri",
  datetime: "date-time",
  json_string: "json-string",
  regex: ""
  // do not set
};
var exactPatterns = /* @__PURE__ */ new Map([
  [base64Charset, base64],
  [base64urlCharset, base64url]
]);
var exactPattern = (p) => exactPatterns.get(p) ?? p;
var stringProcessor = (schema, ctx, _json, _params) => {
  const json2 = _json;
  json2.type = "string";
  const { minimum, maximum, format, patterns, contentEncoding, laxFormat } = aggregateChecks(schema);
  if (typeof minimum === "number")
    json2.minLength = minimum;
  if (typeof maximum === "number")
    json2.maxLength = maximum;
  if (format) {
    json2.format = formatMap[format] ?? format;
    if (json2.format === "")
      delete json2.format;
    if (format === "time" || laxFormat) {
      delete json2.format;
    }
  }
  if (contentEncoding)
    json2.contentEncoding = contentEncoding;
  if (patterns && patterns.size > 0) {
    const patternList = [...patterns].map(exactPattern);
    if (patternList.length === 1)
      json2.pattern = patternList[0].source;
    else if (patternList.length > 1) {
      json2.allOf = [
        ...patternList.map((regex) => ({
          ...ctx.target === "draft-07" || ctx.target === "draft-04" || ctx.target === "openapi-3.0" ? { type: "string" } : {},
          pattern: regex.source
        }))
      ];
    }
  }
};
var numberProcessor = (schema, ctx, _json, params) => {
  const json2 = _json;
  const { minimum, maximum, multipleOf, exclusiveMaximum, exclusiveMinimum, isInt } = aggregateChecks(schema);
  json2.type = isInt ? "integer" : "number";
  const exMin = typeof exclusiveMinimum === "number" && exclusiveMinimum >= (minimum ?? Number.NEGATIVE_INFINITY);
  const exMax = typeof exclusiveMaximum === "number" && exclusiveMaximum <= (maximum ?? Number.POSITIVE_INFINITY);
  const legacy = ctx.target === "draft-04" || ctx.target === "openapi-3.0";
  if (exMin) {
    if (legacy) {
      json2.minimum = exclusiveMinimum;
      json2.exclusiveMinimum = true;
    } else {
      json2.exclusiveMinimum = exclusiveMinimum;
    }
  } else if (typeof minimum === "number") {
    json2.minimum = minimum;
  }
  if (exMax) {
    if (legacy) {
      json2.maximum = exclusiveMaximum;
      json2.exclusiveMaximum = true;
    } else {
      json2.exclusiveMaximum = exclusiveMaximum;
    }
  } else if (typeof maximum === "number") {
    json2.maximum = maximum;
  }
  if (multipleOf) {
    const divisors = /* @__PURE__ */ new Set();
    for (const divisor of multipleOf) {
      if (Number.isFinite(divisor) && divisor !== 0)
        divisors.add(Math.abs(divisor));
      else
        handleUnrepresentable(schema, ctx, json2, params, `A multipleOf divisor of ${divisor} cannot be represented in JSON Schema`);
    }
    const [first, ...rest] = divisors;
    if (first !== void 0)
      json2.multipleOf = first;
    if (rest.length)
      json2.allOf = [...json2.allOf ?? [], ...rest.map((m) => ({ multipleOf: m }))];
  }
};
var booleanProcessor = (_schema, _ctx, json2, _params) => {
  json2.type = "boolean";
};
var bigintProcessor = (schema, ctx, json2, params) => {
  handleUnrepresentable(schema, ctx, json2, params, "BigInt cannot be represented in JSON Schema");
};
var symbolProcessor = (schema, ctx, json2, params) => {
  handleUnrepresentable(schema, ctx, json2, params, "Symbols cannot be represented in JSON Schema");
};
var nullProcessor = (_schema, ctx, json2, _params) => {
  if (ctx.target === "openapi-3.0") {
    json2.type = "string";
    json2.nullable = true;
    json2.enum = [null];
  } else {
    json2.type = "null";
  }
};
var undefinedProcessor = (schema, ctx, json2, params) => {
  handleUnrepresentable(schema, ctx, json2, params, "Undefined cannot be represented in JSON Schema");
};
var voidProcessor = (schema, ctx, json2, params) => {
  handleUnrepresentable(schema, ctx, json2, params, "Void cannot be represented in JSON Schema");
};
var neverProcessor = (_schema, _ctx, json2, _params) => {
  json2.not = {};
};
var anyProcessor = (_schema, _ctx, _json, _params) => {
};
var unknownProcessor = (_schema, _ctx, _json, _params) => {
};
var dateProcessor = (schema, ctx, json2, params) => {
  handleUnrepresentable(schema, ctx, json2, params, "Date cannot be represented in JSON Schema");
};
var enumProcessor = (schema, _ctx, json2, _params) => {
  const def = schema._zod.def;
  const values = getEnumValues(def.entries);
  if (values.length === 0) {
    json2.not = {};
    return;
  }
  if (values.every((v) => typeof v === "number"))
    json2.type = "number";
  if (values.every((v) => typeof v === "string"))
    json2.type = "string";
  json2.enum = values;
};
var literalProcessor = (schema, ctx, json2, params) => {
  const def = schema._zod.def;
  if (def.values.length === 0) {
    json2.not = {};
    return;
  }
  const vals = [];
  for (const val of def.values) {
    if (val === void 0) {
      if (handleUnrepresentable(schema, ctx, json2, params, "Literal `undefined` cannot be represented in JSON Schema"))
        return;
    } else if (typeof val === "bigint") {
      if (handleUnrepresentable(schema, ctx, json2, params, "BigInt literals cannot be represented in JSON Schema"))
        return;
      vals.push(Number(val));
    } else {
      vals.push(val);
    }
  }
  if (vals.length === 0) {
  } else if (vals.length === 1) {
    const val = vals[0];
    json2.type = val === null ? "null" : typeof val;
    if (ctx.target === "draft-04" || ctx.target === "openapi-3.0") {
      json2.enum = [val];
    } else {
      json2.const = val;
    }
  } else {
    if (vals.every((v) => typeof v === "number"))
      json2.type = "number";
    if (vals.every((v) => typeof v === "string"))
      json2.type = "string";
    if (vals.every((v) => typeof v === "boolean"))
      json2.type = "boolean";
    if (vals.every((v) => v === null))
      json2.type = "null";
    json2.enum = vals;
  }
};
var nanProcessor = (schema, ctx, json2, params) => {
  handleUnrepresentable(schema, ctx, json2, params, "NaN cannot be represented in JSON Schema");
};
var templateLiteralProcessor = (schema, _ctx, json2, _params) => {
  const _json = json2;
  const pattern = schema._zod.pattern;
  if (!pattern)
    throw new Error("Pattern not found in template literal");
  _json.type = "string";
  _json.pattern = pattern.source;
};
var fileProcessor = (schema, _ctx, json2, _params) => {
  const _json = json2;
  _json.type = "string";
  _json.format = "binary";
  _json.contentEncoding = "binary";
  const { minimum, maximum, mime } = aggregateChecks(schema);
  if (minimum !== void 0)
    _json.minLength = minimum;
  if (maximum !== void 0)
    _json.maxLength = maximum;
  if (!mime)
    return;
  if (mime.length === 0)
    _json.not = {};
  else if (mime.length === 1)
    _json.contentMediaType = mime[0];
  else
    _json.anyOf = mime.map((m) => ({ contentMediaType: m }));
};
var successProcessor = (_schema, _ctx, json2, _params) => {
  json2.type = "boolean";
};
var customProcessor = (schema, ctx, json2, params) => {
  handleUnrepresentable(schema, ctx, json2, params, "Custom types cannot be represented in JSON Schema");
};
var functionProcessor = (schema, ctx, json2, params) => {
  handleUnrepresentable(schema, ctx, json2, params, "Function types cannot be represented in JSON Schema");
};
var transformProcessor = (schema, ctx, json2, params) => {
  handleUnrepresentable(schema, ctx, json2, params, "Transforms cannot be represented in JSON Schema");
};
var mapProcessor = (schema, ctx, json2, params) => {
  handleUnrepresentable(schema, ctx, json2, params, "Map cannot be represented in JSON Schema");
};
var setProcessor = (schema, ctx, json2, params) => {
  handleUnrepresentable(schema, ctx, json2, params, "Set cannot be represented in JSON Schema");
};
var arrayProcessor = (schema, ctx, _json, params) => {
  const json2 = _json;
  const def = schema._zod.def;
  const { minimum, maximum } = aggregateChecks(schema);
  if (typeof minimum === "number")
    json2.minItems = minimum;
  if (typeof maximum === "number")
    json2.maxItems = maximum;
  json2.type = "array";
  json2.items = processSchema(def.element, ctx, {
    ...params,
    path: [...params.path, "items"]
  });
};
function inputOptin(schema) {
  const def = schema._zod.def;
  if (def.type === "pipe" && def.in._zod.traits.has("$ZodTransform")) {
    return inputOptin(def.out);
  }
  if (def.type === "catch") {
    return inputOptin(def.innerType);
  }
  return schema._zod.optin;
}
var objectProcessor = (schema, ctx, _json, params) => {
  const json2 = _json;
  const def = schema._zod.def;
  const shape = def.shape;
  const symbolKeys = Object.getOwnPropertySymbols(shape);
  if (symbolKeys.length && handleUnrepresentable(schema, ctx, json2, params, "Symbol keys cannot be represented in JSON Schema")) {
    return;
  }
  json2.type = "object";
  json2.properties = {};
  for (const key in shape) {
    assignProp(json2.properties, key, processSchema(shape[key], ctx, {
      ...params,
      path: [...params.path, "properties", key]
    }));
  }
  const requiredKeys = [];
  for (const key of Object.keys(shape)) {
    const field = def.shape[key];
    if (ctx.io === "input" ? inputOptin(field) === void 0 : field._zod.optout === void 0) {
      requiredKeys.push(key);
    }
  }
  if (requiredKeys.length > 0) {
    json2.required = requiredKeys;
  }
  if (def.catchall?._zod.def.type === "never") {
    json2.additionalProperties = false;
  } else if (!def.catchall) {
    if (ctx.io === "output")
      json2.additionalProperties = false;
  } else if (def.catchall) {
    json2.additionalProperties = processSchema(def.catchall, ctx, {
      ...params,
      path: [...params.path, "additionalProperties"]
    });
  }
};
var unionProcessor = (schema, ctx, json2, params) => {
  const def = schema._zod.def;
  const isExclusive = def.inclusive === false;
  const options = def.options.map((x, i) => processSchema(x, ctx, {
    ...params,
    path: [...params.path, isExclusive ? "oneOf" : "anyOf", i]
  }));
  if (isExclusive) {
    json2.oneOf = options;
  } else {
    json2.anyOf = options;
  }
};
var intersectionProcessor = (schema, ctx, json2, params) => {
  const def = schema._zod.def;
  const a = processSchema(def.left, ctx, {
    ...params,
    path: [...params.path, "allOf", 0]
  });
  const b = processSchema(def.right, ctx, {
    ...params,
    path: [...params.path, "allOf", 1]
  });
  const isSimpleIntersection = (val) => "allOf" in val && Object.keys(val).length === 1;
  const allOf = [
    ...isSimpleIntersection(a) ? a.allOf : [a],
    ...isSimpleIntersection(b) ? b.allOf : [b]
  ];
  json2.allOf = allOf;
  ctx.intersections.push(allOf);
};
var tupleProcessor = (schema, ctx, _json, params) => {
  const json2 = _json;
  const def = schema._zod.def;
  json2.type = "array";
  const prefixPath = ctx.target === "draft-2020-12" ? "prefixItems" : "items";
  const restPath = ctx.target === "draft-2020-12" ? "items" : ctx.target === "openapi-3.0" ? "items" : "additionalItems";
  const prefixItems = def.items.map((x, i) => processSchema(x, ctx, {
    ...params,
    path: [...params.path, prefixPath, i]
  }));
  const rest = def.rest ? processSchema(def.rest, ctx, {
    ...params,
    path: [...params.path, restPath, ...ctx.target === "openapi-3.0" ? [def.items.length] : []]
  }) : null;
  let minItems = def.items.length;
  while (minItems > 0) {
    const item = def.items[minItems - 1];
    const optional2 = ctx.io === "input" ? inputOptin(item) !== void 0 : item._zod.optout === "optional";
    if (!optional2)
      break;
    minItems--;
  }
  const maxItems = def.items.length;
  const isClosed = !def.rest;
  if (ctx.target === "draft-2020-12") {
    json2.prefixItems = prefixItems;
    if (isClosed) {
      json2.items = false;
    } else if (rest) {
      json2.items = rest;
    }
    if (minItems > 0)
      json2.minItems = minItems;
    if (isClosed)
      json2.maxItems = maxItems;
  } else if (ctx.target === "openapi-3.0") {
    json2.items = {
      anyOf: prefixItems
    };
    if (rest) {
      json2.items.anyOf.push(rest);
    }
    if (minItems > 0)
      json2.minItems = minItems;
    if (isClosed)
      json2.maxItems = maxItems;
  } else {
    json2.items = prefixItems;
    if (isClosed) {
      json2.additionalItems = false;
    } else if (rest) {
      json2.additionalItems = rest;
    }
    if (minItems > 0)
      json2.minItems = minItems;
    if (isClosed)
      json2.maxItems = maxItems;
  }
  const { minimum, maximum } = aggregateChecks(schema);
  if (typeof minimum === "number")
    json2.minItems = minimum;
  if (typeof maximum === "number")
    json2.maxItems = maximum;
};
function stringifyKeyNames(bySchema, json2, visited) {
  if (json2.$ref) {
    if (visited.has(json2))
      return json2;
    visited.add(json2);
    const def = bySchema.get(json2)?.def;
    if (!def)
      return json2;
    const inlined = stringifyKeyNames(bySchema, def, visited);
    return inlined === def ? json2 : inlined;
  }
  for (const keyword of ["anyOf", "oneOf"]) {
    const branches = json2[keyword];
    if (!Array.isArray(branches))
      continue;
    const mapped = branches.map((branch) => stringifyKeyNames(bySchema, branch, visited));
    if (mapped.some((branch, i) => branch !== branches[i]))
      json2 = { ...json2, [keyword]: mapped };
  }
  const types = Array.isArray(json2.type) ? json2.type : [json2.type];
  const numericType = !types.includes("string") && types.some((t) => t === "number" || t === "integer");
  const values = json2.enum ?? (json2.const !== void 0 ? [json2.const] : void 0);
  if (!numericType && !values?.some((v) => typeof v === "number"))
    return json2;
  const { minimum, maximum, exclusiveMinimum, exclusiveMaximum, multipleOf, format, id, ...rest } = json2;
  if (rest.enum)
    rest.enum = rest.enum.map((v) => typeof v === "number" ? String(v) : v);
  else if (typeof rest.const === "number")
    rest.const = String(rest.const);
  if (!numericType)
    return rest;
  rest.type = "string";
  if (!values)
    rest.pattern = (types.includes("number") ? number : integer).source;
  return rest;
}
var pendingRecords = /* @__PURE__ */ new WeakMap();
function rewriteKeyNames(ctx) {
  const bySchema = /* @__PURE__ */ new Map();
  for (const entry of ctx.seen.values()) {
    if (entry.def && !bySchema.has(entry.schema))
      bySchema.set(entry.schema, entry);
  }
  const rewrites = /* @__PURE__ */ new Map();
  for (const record2 of pendingRecords.get(ctx) ?? []) {
    const seen = ctx.seen.get(record2);
    const names = (seen?.def ?? seen?.schema)?.propertyNames;
    if (!names || names === true || rewrites.has(names))
      continue;
    const rewritten = stringifyKeyNames(bySchema, names, /* @__PURE__ */ new Set());
    if (rewritten !== names)
      rewrites.set(names, rewritten);
  }
  if (!rewrites.size)
    return;
  for (const entry of ctx.seen.values()) {
    for (const carrier of [entry.schema, entry.def]) {
      const rewritten = carrier && rewrites.get(carrier.propertyNames);
      if (rewritten)
        carrier.propertyNames = rewritten;
    }
  }
}
var recordProcessor = (schema, ctx, _json, params) => {
  const json2 = _json;
  const def = schema._zod.def;
  json2.type = "object";
  const keyType = def.keyType;
  const patterns = aggregateChecks(keyType).patterns;
  if (def.mode === "loose" && patterns && patterns.size > 0) {
    const valueSchema = processSchema(def.valueType, ctx, {
      ...params,
      path: [...params.path, "patternProperties", "*"]
    });
    json2.patternProperties = {};
    for (const pattern of patterns) {
      assignProp(json2.patternProperties, exactPattern(pattern).source, valueSchema);
    }
  } else {
    if (ctx.target === "draft-07" || ctx.target === "draft-2020-12") {
      json2.propertyNames = processSchema(def.keyType, ctx, {
        ...params,
        path: [...params.path, "propertyNames"]
      });
      let pending = pendingRecords.get(ctx);
      if (!pending) {
        pending = [];
        pendingRecords.set(ctx, pending);
        ctx.deferred.push(() => rewriteKeyNames(ctx));
      }
      pending.push(schema);
    }
    json2.additionalProperties = processSchema(def.valueType, ctx, {
      ...params,
      path: [...params.path, "additionalProperties"]
    });
  }
  const keyValues = keyType._zod.values;
  const omittableOnInput = ctx.io === "input" && inputOptin(def.valueType) !== void 0;
  if (keyValues && !def.partial && !omittableOnInput) {
    const validKeyValues = [...keyValues].filter((v) => typeof v === "string" || typeof v === "number");
    if (validKeyValues.length > 0) {
      json2.required = validKeyValues.map(String);
    }
  }
};
var nullableProcessor = (schema, ctx, json2, params) => {
  const def = schema._zod.def;
  const inner = processSchema(def.innerType, ctx, params);
  const seen = ctx.seen.get(schema);
  if (ctx.target === "openapi-3.0") {
    seen.ref = def.innerType;
    json2.nullable = true;
  } else {
    json2.anyOf = [inner, { type: "null" }];
  }
};
var nonoptionalProcessor = (schema, ctx, _json, params) => {
  const def = schema._zod.def;
  processSchema(def.innerType, ctx, params);
  const seen = ctx.seen.get(schema);
  seen.ref = def.innerType;
};
var UNREPRESENTABLE_DEFAULT = /* @__PURE__ */ Symbol();
function serializeDefaultValue(value, schema, ctx, json2, params) {
  let unrepresentable = false;
  const serialized = JSON.stringify(value, (_, val) => {
    if (typeof val !== "bigint")
      return val;
    unrepresentable = true;
    return null;
  });
  if (!unrepresentable)
    return JSON.parse(serialized);
  handleUnrepresentable(schema, ctx, json2, params, "BigInt defaults cannot be represented in JSON Schema");
  return UNREPRESENTABLE_DEFAULT;
}
var defaultProcessor = (schema, ctx, json2, params) => {
  const def = schema._zod.def;
  processSchema(def.innerType, ctx, params);
  const seen = ctx.seen.get(schema);
  seen.ref = def.innerType;
  const value = serializeDefaultValue(def.defaultValue, schema, ctx, json2, params);
  if (value !== UNREPRESENTABLE_DEFAULT)
    json2.default = value;
};
var prefaultProcessor = (schema, ctx, json2, params) => {
  const def = schema._zod.def;
  processSchema(def.innerType, ctx, params);
  const seen = ctx.seen.get(schema);
  seen.ref = def.innerType;
  if (ctx.io !== "input")
    return;
  const value = serializeDefaultValue(def.defaultValue, schema, ctx, json2, params);
  if (value !== UNREPRESENTABLE_DEFAULT)
    json2._prefault = value;
};
var catchProcessor = (schema, ctx, json2, params) => {
  const def = schema._zod.def;
  processSchema(def.innerType, ctx, params);
  const seen = ctx.seen.get(schema);
  seen.ref = def.innerType;
  let catchValue;
  try {
    catchValue = def.catchValue(void 0);
  } catch {
    handleUnrepresentable(schema, ctx, json2, params, "Dynamic catch values are not supported in JSON Schema");
    return;
  }
  json2.default = catchValue;
};
var pipeProcessor = (schema, ctx, _json, params) => {
  const def = schema._zod.def;
  const inIsTransform = def.in._zod.traits.has("$ZodTransform");
  const innerType = ctx.io === "input" ? inIsTransform ? def.out : def.in : def.out;
  processSchema(innerType, ctx, params);
  const seen = ctx.seen.get(schema);
  seen.ref = innerType;
};
var readonlyProcessor = (schema, ctx, json2, params) => {
  const def = schema._zod.def;
  processSchema(def.innerType, ctx, params);
  const seen = ctx.seen.get(schema);
  seen.ref = def.innerType;
  json2.readOnly = true;
};
var promiseProcessor = (schema, ctx, _json, params) => {
  const def = schema._zod.def;
  processSchema(def.innerType, ctx, params);
  const seen = ctx.seen.get(schema);
  seen.ref = def.innerType;
};
var optionalProcessor = (schema, ctx, _json, params) => {
  const def = schema._zod.def;
  processSchema(def.innerType, ctx, params);
  const seen = ctx.seen.get(schema);
  seen.ref = def.innerType;
};
var lazyProcessor = (schema, ctx, _json, params) => {
  const innerType = schema._zod.innerType;
  processSchema(innerType, ctx, params);
  const seen = ctx.seen.get(schema);
  seen.ref = innerType;
};
var allProcessors = {
  string: stringProcessor,
  number: numberProcessor,
  boolean: booleanProcessor,
  bigint: bigintProcessor,
  symbol: symbolProcessor,
  null: nullProcessor,
  undefined: undefinedProcessor,
  void: voidProcessor,
  never: neverProcessor,
  any: anyProcessor,
  unknown: unknownProcessor,
  date: dateProcessor,
  enum: enumProcessor,
  literal: literalProcessor,
  nan: nanProcessor,
  template_literal: templateLiteralProcessor,
  file: fileProcessor,
  success: successProcessor,
  custom: customProcessor,
  function: functionProcessor,
  transform: transformProcessor,
  map: mapProcessor,
  set: setProcessor,
  array: arrayProcessor,
  object: objectProcessor,
  union: unionProcessor,
  intersection: intersectionProcessor,
  tuple: tupleProcessor,
  record: recordProcessor,
  nullable: nullableProcessor,
  nonoptional: nonoptionalProcessor,
  default: defaultProcessor,
  prefault: prefaultProcessor,
  catch: catchProcessor,
  pipe: pipeProcessor,
  readonly: readonlyProcessor,
  promise: promiseProcessor,
  optional: optionalProcessor,
  lazy: lazyProcessor
};
function toJSONSchema(input2, params) {
  if ("_idmap" in input2) {
    const registry2 = input2;
    const ctx2 = initializeContext({ ...params, processors: allProcessors });
    const defs = {};
    for (const entry of registry2._idmap.entries()) {
      const [_, schema] = entry;
      processSchema(schema, ctx2);
    }
    const schemas = {};
    const external = {
      registry: registry2,
      uri: params?.uri,
      defs
    };
    ctx2.external = external;
    for (const entry of registry2._idmap.entries()) {
      const [key, schema] = entry;
      extractDefs(ctx2, schema);
      assignProp(schemas, key, finalize(ctx2, schema));
    }
    if (Object.keys(defs).length > 0) {
      const defsSegment = ctx2.target === "draft-2020-12" ? "$defs" : "definitions";
      schemas.__shared = {
        [defsSegment]: defs
      };
    }
    return { schemas };
  }
  const ctx = initializeContext({ ...params, processors: allProcessors });
  processSchema(input2, ctx);
  extractDefs(ctx, input2);
  return finalize(ctx, input2);
}

// tools/compiler/node_modules/zod/v4/core/json-schema-generator.js
var JSONSchemaGenerator = class {
  /** @deprecated Access via ctx instead */
  get metadataRegistry() {
    return this.ctx.metadataRegistry;
  }
  /** @deprecated Access via ctx instead */
  get target() {
    return this.ctx.target;
  }
  // annotated so the .d.cts emits an indexed access rather than an inline `import()` of an ESM path
  /** @deprecated Access via ctx instead */
  get unrepresentable() {
    return this.ctx.unrepresentable;
  }
  /** @deprecated Access via ctx instead */
  get override() {
    return this.ctx.override;
  }
  /** @deprecated Access via ctx instead */
  get io() {
    return this.ctx.io;
  }
  /** @deprecated Access via ctx instead */
  get counter() {
    return this.ctx.counter;
  }
  set counter(value) {
    this.ctx.counter = value;
  }
  /** @deprecated Access via ctx instead */
  get seen() {
    return this.ctx.seen;
  }
  constructor(params) {
    let normalizedTarget = params?.target ?? "draft-2020-12";
    if (normalizedTarget === "draft-4")
      normalizedTarget = "draft-04";
    if (normalizedTarget === "draft-7")
      normalizedTarget = "draft-07";
    this.ctx = initializeContext({
      processors: allProcessors,
      target: normalizedTarget,
      ...params?.metadata && { metadata: params.metadata },
      ...params?.unrepresentable && { unrepresentable: params.unrepresentable },
      ...params?.override && { override: params.override },
      ...params?.io && { io: params.io }
    });
  }
  /**
   * Process a schema to prepare it for JSON Schema generation.
   * This must be called before emit().
   */
  process(schema, _params = { path: [], schemaPath: [] }) {
    return processSchema(schema, this.ctx, _params);
  }
  /**
   * Emit the final JSON Schema after processing.
   * Must call process() first.
   */
  emit(schema, _params) {
    if (_params) {
      if (_params.cycles)
        this.ctx.cycles = _params.cycles;
      if (_params.reused)
        this.ctx.reused = _params.reused;
      if (_params.external)
        this.ctx.external = _params.external;
    }
    this.ctx.sharedDefsExtractedFor = void 0;
    this.ctx.sharedEmitDoneFor = void 0;
    extractDefs(this.ctx, schema);
    const result = finalize(this.ctx, schema);
    const { "~standard": _, ...plainResult } = result;
    return plainResult;
  }
};

// tools/compiler/node_modules/zod/v4/core/json-schema.js
var json_schema_exports = {};

// tools/compiler/node_modules/zod/v4/classic/schemas.js
var schemas_exports2 = {};
__export(schemas_exports2, {
  ZodAny: () => ZodAny,
  ZodArray: () => ZodArray,
  ZodBase64: () => ZodBase64,
  ZodBase64URL: () => ZodBase64URL,
  ZodBigInt: () => ZodBigInt,
  ZodBigIntFormat: () => ZodBigIntFormat,
  ZodBoolean: () => ZodBoolean,
  ZodCIDRv4: () => ZodCIDRv4,
  ZodCIDRv6: () => ZodCIDRv6,
  ZodCUID: () => ZodCUID,
  ZodCUID2: () => ZodCUID2,
  ZodCatch: () => ZodCatch,
  ZodCodec: () => ZodCodec,
  ZodCreditCard: () => ZodCreditCard,
  ZodCustom: () => ZodCustom,
  ZodCustomStringFormat: () => ZodCustomStringFormat,
  ZodDate: () => ZodDate,
  ZodDefault: () => ZodDefault,
  ZodDiscriminatedUnion: () => ZodDiscriminatedUnion,
  ZodE164: () => ZodE164,
  ZodEmail: () => ZodEmail,
  ZodEmoji: () => ZodEmoji,
  ZodEnum: () => ZodEnum,
  ZodExactOptional: () => ZodExactOptional,
  ZodFile: () => ZodFile,
  ZodFunction: () => ZodFunction,
  ZodGUID: () => ZodGUID,
  ZodIBAN: () => ZodIBAN,
  ZodIPv4: () => ZodIPv4,
  ZodIPv6: () => ZodIPv6,
  ZodISODate: () => ZodISODate,
  ZodISODateTime: () => ZodISODateTime,
  ZodISODuration: () => ZodISODuration,
  ZodISOTime: () => ZodISOTime,
  ZodInstanceOf: () => ZodInstanceOf,
  ZodIntersection: () => ZodIntersection,
  ZodJWT: () => ZodJWT,
  ZodKSUID: () => ZodKSUID,
  ZodLazy: () => ZodLazy,
  ZodLiteral: () => ZodLiteral,
  ZodMAC: () => ZodMAC,
  ZodMap: () => ZodMap,
  ZodNaN: () => ZodNaN,
  ZodNanoID: () => ZodNanoID,
  ZodNever: () => ZodNever,
  ZodNonOptional: () => ZodNonOptional,
  ZodNull: () => ZodNull,
  ZodNullable: () => ZodNullable,
  ZodNumber: () => ZodNumber,
  ZodNumberFormat: () => ZodNumberFormat,
  ZodObject: () => ZodObject,
  ZodOptional: () => ZodOptional,
  ZodPipe: () => ZodPipe,
  ZodPrefault: () => ZodPrefault,
  ZodPreprocess: () => ZodPreprocess,
  ZodPromise: () => ZodPromise,
  ZodReadonly: () => ZodReadonly,
  ZodRecord: () => ZodRecord,
  ZodSet: () => ZodSet,
  ZodString: () => ZodString,
  ZodStringFormat: () => ZodStringFormat,
  ZodSuccess: () => ZodSuccess,
  ZodSymbol: () => ZodSymbol,
  ZodTemplateLiteral: () => ZodTemplateLiteral,
  ZodTransform: () => ZodTransform,
  ZodTuple: () => ZodTuple,
  ZodType: () => ZodType,
  ZodULID: () => ZodULID,
  ZodURL: () => ZodURL,
  ZodUUID: () => ZodUUID,
  ZodUndefined: () => ZodUndefined,
  ZodUnion: () => ZodUnion,
  ZodUnknown: () => ZodUnknown,
  ZodVoid: () => ZodVoid,
  ZodXID: () => ZodXID,
  ZodXor: () => ZodXor,
  _ZodString: () => _ZodString,
  _default: () => _default2,
  _function: () => _function,
  any: () => any,
  array: () => array,
  base64: () => base642,
  base64url: () => base64url2,
  bigint: () => bigint2,
  boolean: () => boolean2,
  catch: () => _catch2,
  check: () => check,
  cidrv4: () => cidrv42,
  cidrv6: () => cidrv62,
  codec: () => codec,
  creditCard: () => creditCard2,
  cuid: () => cuid3,
  cuid2: () => cuid22,
  currencyCode: () => currencyCode2,
  custom: () => custom,
  date: () => date2,
  describe: () => describe2,
  discriminatedUnion: () => discriminatedUnion,
  e164: () => e1642,
  email: () => email2,
  emoji: () => emoji2,
  enum: () => _enum2,
  exactOptional: () => exactOptional,
  file: () => file,
  float32: () => float32,
  float64: () => float64,
  function: () => _function,
  guid: () => guid2,
  hash: () => hash,
  hex: () => hex2,
  hostname: () => hostname2,
  httpUrl: () => httpUrl,
  iban: () => iban2,
  instanceof: () => _instanceof,
  int: () => int,
  int32: () => int32,
  int64: () => int64,
  intersection: () => intersection,
  invertCodec: () => invertCodec,
  ipv4: () => ipv42,
  ipv6: () => ipv62,
  json: () => json,
  jwt: () => jwt,
  keyof: () => keyof,
  ksuid: () => ksuid2,
  lazy: () => lazy,
  literal: () => literal,
  looseObject: () => looseObject,
  looseRecord: () => looseRecord,
  mac: () => mac2,
  map: () => map,
  meta: () => meta2,
  nan: () => nan,
  nanoid: () => nanoid2,
  nativeEnum: () => nativeEnum,
  never: () => never,
  nonoptional: () => nonoptional,
  null: () => _null3,
  nullable: () => nullable,
  nullish: () => nullish2,
  number: () => number2,
  object: () => object,
  optional: () => optional,
  partialRecord: () => partialRecord,
  pipe: () => pipe,
  prefault: () => prefault,
  preprocess: () => preprocess,
  promise: () => promise,
  readonly: () => readonly,
  record: () => record,
  refine: () => refine,
  set: () => set,
  strictObject: () => strictObject,
  string: () => string2,
  stringFormat: () => stringFormat,
  stringbool: () => stringbool,
  success: () => success,
  superRefine: () => superRefine,
  symbol: () => symbol,
  templateLiteral: () => templateLiteral,
  transform: () => transform,
  tuple: () => tuple,
  uint32: () => uint32,
  uint64: () => uint64,
  ulid: () => ulid2,
  undefined: () => _undefined3,
  union: () => union,
  unknown: () => unknown,
  url: () => url,
  uuid: () => uuid2,
  uuidv4: () => uuidv4,
  uuidv6: () => uuidv6,
  uuidv7: () => uuidv7,
  void: () => _void2,
  xid: () => xid2,
  xor: () => xor
});

// tools/compiler/node_modules/zod/v4/classic/checks.js
var checks_exports2 = {};
__export(checks_exports2, {
  endsWith: () => _endsWith,
  gt: () => _gt,
  gte: () => _gte,
  includes: () => _includes,
  length: () => _length,
  lowercase: () => _lowercase,
  lt: () => _lt,
  lte: () => _lte,
  maxLength: () => _maxLength,
  maxSize: () => _maxSize,
  mime: () => _mime,
  minLength: () => _minLength,
  minSize: () => _minSize,
  multipleOf: () => _multipleOf,
  negative: () => _negative,
  nonnegative: () => _nonnegative,
  nonpositive: () => _nonpositive,
  normalize: () => _normalize,
  overwrite: () => _overwrite,
  positive: () => _positive,
  properties: () => _properties,
  property: () => _property,
  regex: () => _regex,
  size: () => _size,
  slugify: () => _slugify,
  startsWith: () => _startsWith,
  toLowerCase: () => _toLowerCase,
  toUpperCase: () => _toUpperCase,
  trim: () => _trim,
  uppercase: () => _uppercase
});

// tools/compiler/node_modules/zod/v4/classic/errors.js
var _installedErrorProtos = /* @__PURE__ */ new WeakSet([Object.prototype, Error.prototype]);
function _lazyMethod(proto, key, make) {
  Object.defineProperty(proto, key, {
    configurable: true,
    enumerable: false,
    get() {
      const value = make(this);
      Object.defineProperty(this, key, { value, configurable: true, writable: true });
      return value;
    },
    set(value) {
      Object.defineProperty(this, key, { value, configurable: true, writable: true });
    }
  });
}
var initializer2 = (inst, issues) => {
  $ZodError.init(inst, issues);
  inst.name = "ZodError";
  const proto = Object.getPrototypeOf(inst);
  if (_installedErrorProtos.has(proto))
    return;
  _installedErrorProtos.add(proto);
  _lazyMethod(proto, "format", (self) => (mapper) => formatError(self, mapper));
  _lazyMethod(proto, "flatten", (self) => (mapper) => flattenError(self, mapper));
  _lazyMethod(proto, "addIssue", (self) => (issue2) => {
    self.issues.push(issue2);
    self.message = JSON.stringify(self.issues, jsonStringifyReplacer, 2);
  });
  _lazyMethod(proto, "addIssues", (self) => (issues2) => {
    self.issues.push(...issues2);
    self.message = JSON.stringify(self.issues, jsonStringifyReplacer, 2);
  });
  Object.defineProperty(proto, "isEmpty", {
    configurable: true,
    enumerable: false,
    get() {
      return this.issues.length === 0;
    }
  });
};
var ZodError = /* @__PURE__ */ $constructor("ZodError", initializer2);
var ZodRealError = /* @__PURE__ */ $constructor("ZodError", initializer2, void 0, {
  Parent: Error
});

// tools/compiler/node_modules/zod/v4/classic/parse.js
var parse2 = /* @__PURE__ */ _parse(ZodRealError);
var parseAsync2 = /* @__PURE__ */ _parseAsync(ZodRealError);
var safeParse2 = /* @__PURE__ */ _safeParse(ZodRealError);
var safeParseAsync2 = /* @__PURE__ */ _safeParseAsync(ZodRealError);
var encode2 = /* @__PURE__ */ _encode(ZodRealError);
var decode2 = /* @__PURE__ */ _decode(ZodRealError);
var encodeAsync2 = /* @__PURE__ */ _encodeAsync(ZodRealError);
var decodeAsync2 = /* @__PURE__ */ _decodeAsync(ZodRealError);
var safeEncode2 = /* @__PURE__ */ _safeEncode(ZodRealError);
var safeDecode2 = /* @__PURE__ */ _safeDecode(ZodRealError);
var safeEncodeAsync2 = /* @__PURE__ */ _safeEncodeAsync(ZodRealError);
var safeDecodeAsync2 = /* @__PURE__ */ _safeDecodeAsync(ZodRealError);

// tools/compiler/node_modules/zod/v4/classic/schemas.js
function _ensureDefaultLocale() {
  if (!globalConfig.localeError)
    config(en_default());
}
function _ensureDefaultMemoizer() {
  if (!globalConfig.memoizer)
    config({ memoizer: memoizer() });
}
var ZodType = /* @__PURE__ */ $constructor("ZodType", (inst, def) => {
  _ensureDefaultLocale();
  $ZodType.init(inst, def);
  inst.def = def;
  inst.type = def.type;
  return inst;
}, {
  check(...chks) {
    const def = this.def;
    return this.clone(util_exports.mergeDefs(def, {
      checks: [
        ...def.checks ?? [],
        ...chks.map((ch) => typeof ch === "function" ? { _zod: { check: ch, def: { check: "custom" }, onattach: [] } } : ch)
      ]
    }), { parent: true });
  },
  with(...chks) {
    return this.check(...chks);
  },
  clone(def, params) {
    return clone(this, def, params);
  },
  brand() {
    return this;
  },
  register(reg, meta3) {
    reg.add(this, meta3);
    return this;
  },
  refine(check2, params) {
    return this.check(refine(check2, params));
  },
  superRefine(refinement, params) {
    return this.check(superRefine(refinement, params));
  },
  overwrite(fn) {
    return this.check(_overwrite(fn));
  },
  optional() {
    return optional(this);
  },
  exactOptional() {
    return exactOptional(this);
  },
  nullable() {
    return nullable(this);
  },
  nullish() {
    return optional(nullable(this));
  },
  nonoptional(params) {
    return nonoptional(this, params);
  },
  array() {
    return array(this);
  },
  or(arg) {
    return union([this, arg]);
  },
  and(arg) {
    return intersection(this, arg);
  },
  transform(tx) {
    return pipe(this, transform(tx));
  },
  default(d) {
    return _default2(this, d);
  },
  prefault(d) {
    return prefault(this, d);
  },
  catch(params) {
    return _catch2(this, params);
  },
  pipe(target) {
    return pipe(this, target);
  },
  readonly() {
    return readonly(this);
  },
  describe(description) {
    const cl = this.clone();
    globalRegistry.add(cl, { description });
    return cl;
  },
  meta(...args) {
    if (args.length === 0)
      return globalRegistry.get(this);
    const cl = this.clone();
    globalRegistry.add(cl, args[0]);
    return cl;
  },
  isOptional() {
    return this.safeParse(void 0).success;
  },
  isNullable() {
    return this.safeParse(null).success;
  },
  apply(fn, ...args) {
    return args.length === 0 ? fn(this) : fn(this, ...args);
  },
  // Overrides core's `~standard` to add `jsonSchema`. Must stay a prototype entry: redefining it per instance demotes instances to dictionary mode.
  get "~standard"() {
    return util_exports.hide(this, "~standard", {
      ...standardProps(this),
      jsonSchema: {
        input: createStandardJSONSchemaMethod(this, "input"),
        output: createStandardJSONSchemaMethod(this, "output")
      }
    });
  },
  set "~standard"(value) {
    util_exports.own(this, "~standard", value);
  },
  parse: function _parse2(data, params) {
    return parse2(this, data, params, { callee: _parse2 });
  },
  parseAsync: async function _parseAsync2(data, params) {
    return await parseAsync2(this, data, params, { callee: _parseAsync2 });
  },
  safeParse(data, params) {
    return safeParse2(this, data, params);
  },
  async safeParseAsync(data, params) {
    return safeParseAsync2(this, data, params);
  },
  // `spa` is an alias: same function object as `safeParseAsync`, as before.
  get spa() {
    return this?.safeParseAsync;
  },
  set spa(value) {
    util_exports.own(this, "spa", value);
  },
  validate(data, params) {
    return validate(this, data, params);
  },
  validateAsync(data, params) {
    return validateAsync(this, data, params);
  },
  encode: function _encode2(data, params) {
    return encode2(this, data, params, { callee: _encode2 });
  },
  decode: function _decode2(data, params) {
    return decode2(this, data, params, { callee: _decode2 });
  },
  encodeAsync: async function _encodeAsync2(data, params) {
    return await encodeAsync2(this, data, params, { callee: _encodeAsync2 });
  },
  decodeAsync: async function _decodeAsync2(data, params) {
    return await decodeAsync2(this, data, params, { callee: _decodeAsync2 });
  },
  safeEncode(data, params) {
    return safeEncode2(this, data, params);
  },
  safeDecode(data, params) {
    return safeDecode2(this, data, params);
  },
  async safeEncodeAsync(data, params) {
    return safeEncodeAsync2(this, data, params);
  },
  async safeDecodeAsync(data, params) {
    return safeDecodeAsync2(this, data, params);
  },
  toJSONSchema(params) {
    return createToJSONSchemaMethod(this, {})(params);
  },
  // Reads through to the registry on every access, so it must not cache.
  get description() {
    return globalRegistry.get(this)?.description;
  },
  // No setter: `schema._def = x` throws, as it did when `_def` was a non-writable own property.
  get _def() {
    return this._zod.def;
  }
});
var _ZodString = /* @__PURE__ */ $constructor(
  "_ZodString",
  (inst, def) => {
    $ZodString.init(inst, def);
    ZodType.init(inst, def);
    inst._zod.processJSONSchema = (ctx, json2, params) => stringProcessor(inst, ctx, json2, params);
  },
  /* @__PURE__ */ util_exports.derived({
    format: (inst) => aggregateChecks(inst).format ?? null,
    minLength: (inst) => aggregateChecks(inst).minimum ?? null,
    maxLength: (inst) => aggregateChecks(inst).maximum ?? null
  }, {
    regex(...args) {
      return this.check(_regex(...args));
    },
    includes(...args) {
      return this.check(_includes(...args));
    },
    startsWith(...args) {
      return this.check(_startsWith(...args));
    },
    endsWith(...args) {
      return this.check(_endsWith(...args));
    },
    min(...args) {
      return this.check(_minLength(...args));
    },
    max(...args) {
      return this.check(_maxLength(...args));
    },
    length(...args) {
      return this.check(_length(...args));
    },
    nonempty(...args) {
      return this.check(_minLength(1, ...args));
    },
    lowercase(params) {
      return this.check(_lowercase(params));
    },
    uppercase(params) {
      return this.check(_uppercase(params));
    },
    trim() {
      return this.check(_trim());
    },
    normalize(...args) {
      return this.check(_normalize(...args));
    },
    toLowerCase() {
      return this.check(_toLowerCase());
    },
    toUpperCase() {
      return this.check(_toUpperCase());
    },
    slugify() {
      return this.check(_slugify());
    }
  })
);
var ZodString = /* @__PURE__ */ $constructor("ZodString", (inst, def) => {
  $ZodString.init(inst, def);
  _ZodString.init(inst, def);
}, {
  email(params) {
    return this.check(_email(ZodEmail, params));
  },
  url(params) {
    return this.check(_url(ZodURL, params));
  },
  jwt(params) {
    return this.check(_jwt(ZodJWT, params));
  },
  emoji(params) {
    return this.check(_emoji2(ZodEmoji, params));
  },
  guid(params) {
    return this.check(_guid(ZodGUID, params));
  },
  uuid(params) {
    return this.check(_uuid(ZodUUID, params));
  },
  uuidv4(params) {
    return this.check(_uuidv4(ZodUUID, params));
  },
  uuidv6(params) {
    return this.check(_uuidv6(ZodUUID, params));
  },
  uuidv7(params) {
    return this.check(_uuidv7(ZodUUID, params));
  },
  nanoid(params) {
    return this.check(_nanoid(ZodNanoID, params));
  },
  cuid(params) {
    return this.check(_cuid(ZodCUID, params));
  },
  cuid2(params) {
    return this.check(_cuid2(ZodCUID2, params));
  },
  ulid(params) {
    return this.check(_ulid(ZodULID, params));
  },
  base64(params) {
    return this.check(_base64(ZodBase64, params));
  },
  base64url(params) {
    return this.check(_base64url(ZodBase64URL, params));
  },
  xid(params) {
    return this.check(_xid(ZodXID, params));
  },
  ksuid(params) {
    return this.check(_ksuid(ZodKSUID, params));
  },
  ipv4(params) {
    return this.check(_ipv4(ZodIPv4, params));
  },
  ipv6(params) {
    return this.check(_ipv6(ZodIPv6, params));
  },
  cidrv4(params) {
    return this.check(_cidrv4(ZodCIDRv4, params));
  },
  cidrv6(params) {
    return this.check(_cidrv6(ZodCIDRv6, params));
  },
  e164(params) {
    return this.check(_e164(ZodE164, params));
  },
  datetime(params) {
    return this.check(_isoDateTime(ZodISODateTime, params));
  },
  date(params) {
    return this.check(_isoDate(ZodISODate, params));
  },
  time(params) {
    return this.check(_isoTime(ZodISOTime, params));
  },
  duration(params) {
    return this.check(_isoDuration(ZodISODuration, params));
  }
});
function string2(params) {
  return _string(ZodString, params);
}
var ZodStringFormat = /* @__PURE__ */ $constructor("ZodStringFormat", (inst, def) => {
  $ZodStringFormat.init(inst, def);
  _ZodString.init(inst, def);
});
var ZodISODateTime = /* @__PURE__ */ $constructor("ZodISODateTime", (inst, def) => {
  $ZodISODateTime.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodISODate = /* @__PURE__ */ $constructor("ZodISODate", (inst, def) => {
  $ZodISODate.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodISOTime = /* @__PURE__ */ $constructor("ZodISOTime", (inst, def) => {
  $ZodISOTime.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodISODuration = /* @__PURE__ */ $constructor("ZodISODuration", (inst, def) => {
  $ZodISODuration.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodEmail = /* @__PURE__ */ $constructor("ZodEmail", (inst, def) => {
  $ZodEmail.init(inst, def);
  ZodStringFormat.init(inst, def);
});
function email2(params) {
  return _email(ZodEmail, params);
}
var ZodGUID = /* @__PURE__ */ $constructor("ZodGUID", (inst, def) => {
  $ZodGUID.init(inst, def);
  ZodStringFormat.init(inst, def);
});
function guid2(params) {
  return _guid(ZodGUID, params);
}
var ZodUUID = /* @__PURE__ */ $constructor("ZodUUID", (inst, def) => {
  $ZodUUID.init(inst, def);
  ZodStringFormat.init(inst, def);
});
function uuid2(params) {
  return _uuid(ZodUUID, params);
}
function uuidv4(params) {
  return _uuidv4(ZodUUID, params);
}
function uuidv6(params) {
  return _uuidv6(ZodUUID, params);
}
function uuidv7(params) {
  return _uuidv7(ZodUUID, params);
}
var ZodURL = /* @__PURE__ */ $constructor("ZodURL", (inst, def) => {
  $ZodURL.init(inst, def);
  ZodStringFormat.init(inst, def);
});
function url(params) {
  return _url(ZodURL, params);
}
function httpUrl(params) {
  return _url(ZodURL, {
    protocol: httpProtocol,
    hostname: domain,
    ...util_exports.normalizeParams(params)
  });
}
var ZodEmoji = /* @__PURE__ */ $constructor("ZodEmoji", (inst, def) => {
  $ZodEmoji.init(inst, def);
  ZodStringFormat.init(inst, def);
});
function emoji2(params) {
  return _emoji2(ZodEmoji, params);
}
var ZodNanoID = /* @__PURE__ */ $constructor("ZodNanoID", (inst, def) => {
  $ZodNanoID.init(inst, def);
  ZodStringFormat.init(inst, def);
});
function nanoid2(params) {
  return _nanoid(ZodNanoID, params);
}
var ZodCUID = /* @__PURE__ */ $constructor("ZodCUID", (inst, def) => {
  $ZodCUID.init(inst, def);
  ZodStringFormat.init(inst, def);
});
function cuid3(params) {
  return _cuid(ZodCUID, params);
}
var ZodCUID2 = /* @__PURE__ */ $constructor("ZodCUID2", (inst, def) => {
  $ZodCUID2.init(inst, def);
  ZodStringFormat.init(inst, def);
});
function cuid22(params) {
  return _cuid2(ZodCUID2, params);
}
var ZodULID = /* @__PURE__ */ $constructor("ZodULID", (inst, def) => {
  $ZodULID.init(inst, def);
  ZodStringFormat.init(inst, def);
});
function ulid2(params) {
  return _ulid(ZodULID, params);
}
var ZodXID = /* @__PURE__ */ $constructor("ZodXID", (inst, def) => {
  $ZodXID.init(inst, def);
  ZodStringFormat.init(inst, def);
});
function xid2(params) {
  return _xid(ZodXID, params);
}
var ZodKSUID = /* @__PURE__ */ $constructor("ZodKSUID", (inst, def) => {
  $ZodKSUID.init(inst, def);
  ZodStringFormat.init(inst, def);
});
function ksuid2(params) {
  return _ksuid(ZodKSUID, params);
}
var ZodIPv4 = /* @__PURE__ */ $constructor("ZodIPv4", (inst, def) => {
  $ZodIPv4.init(inst, def);
  ZodStringFormat.init(inst, def);
});
function ipv42(params) {
  return _ipv4(ZodIPv4, params);
}
var ZodMAC = /* @__PURE__ */ $constructor("ZodMAC", (inst, def) => {
  $ZodMAC.init(inst, def);
  ZodStringFormat.init(inst, def);
});
function mac2(params) {
  return _mac(ZodMAC, params);
}
var ZodIPv6 = /* @__PURE__ */ $constructor("ZodIPv6", (inst, def) => {
  $ZodIPv6.init(inst, def);
  ZodStringFormat.init(inst, def);
});
function ipv62(params) {
  return _ipv6(ZodIPv6, params);
}
var ZodCIDRv4 = /* @__PURE__ */ $constructor("ZodCIDRv4", (inst, def) => {
  $ZodCIDRv4.init(inst, def);
  ZodStringFormat.init(inst, def);
});
function cidrv42(params) {
  return _cidrv4(ZodCIDRv4, params);
}
var ZodCIDRv6 = /* @__PURE__ */ $constructor("ZodCIDRv6", (inst, def) => {
  $ZodCIDRv6.init(inst, def);
  ZodStringFormat.init(inst, def);
});
function cidrv62(params) {
  return _cidrv6(ZodCIDRv6, params);
}
var ZodBase64 = /* @__PURE__ */ $constructor("ZodBase64", (inst, def) => {
  $ZodBase64.init(inst, def);
  ZodStringFormat.init(inst, def);
});
function base642(params) {
  return _base64(ZodBase64, params);
}
var ZodBase64URL = /* @__PURE__ */ $constructor("ZodBase64URL", (inst, def) => {
  $ZodBase64URL.init(inst, def);
  ZodStringFormat.init(inst, def);
});
function base64url2(params) {
  return _base64url(ZodBase64URL, params);
}
var ZodE164 = /* @__PURE__ */ $constructor("ZodE164", (inst, def) => {
  $ZodE164.init(inst, def);
  ZodStringFormat.init(inst, def);
});
function e1642(params) {
  return _e164(ZodE164, params);
}
var ZodCreditCard = /* @__PURE__ */ $constructor("ZodCreditCard", (inst, def) => {
  $ZodCreditCard.init(inst, def);
  ZodStringFormat.init(inst, def);
});
function creditCard2(params) {
  return _creditCard(ZodCreditCard, params);
}
var ZodIBAN = /* @__PURE__ */ $constructor("ZodIBAN", (inst, def) => {
  $ZodIBAN.init(inst, def);
  ZodStringFormat.init(inst, def);
});
function iban2(params) {
  return _iban(ZodIBAN, params);
}
var ZodJWT = /* @__PURE__ */ $constructor("ZodJWT", (inst, def) => {
  $ZodJWT.init(inst, def);
  ZodStringFormat.init(inst, def);
});
function jwt(params) {
  return _jwt(ZodJWT, params);
}
var ZodCustomStringFormat = /* @__PURE__ */ $constructor("ZodCustomStringFormat", (inst, def) => {
  $ZodCustomStringFormat.init(inst, def);
  ZodStringFormat.init(inst, def);
});
function stringFormat(format, fnOrRegex, _params = {}) {
  return _stringFormat(ZodCustomStringFormat, format, fnOrRegex, _params);
}
function hostname2(_params) {
  return _stringFormat(ZodCustomStringFormat, "hostname", hostname, _params);
}
function hex2(_params) {
  return _stringFormat(ZodCustomStringFormat, "hex", hex, _params);
}
function currencyCode2(_params) {
  return _stringFormat(ZodCustomStringFormat, "currency_code", currencyCode, _params);
}
function hash(alg, params) {
  const enc = params?.enc ?? "hex";
  const format = `${alg}_${enc}`;
  const regex = regexes_exports[format];
  if (!regex)
    throw new Error(`Unrecognized hash format: ${format}`);
  return _stringFormat(ZodCustomStringFormat, format, regex, params);
}
var ZodNumber = /* @__PURE__ */ $constructor(
  "ZodNumber",
  (inst, def) => {
    $ZodNumber.init(inst, def);
    ZodType.init(inst, def);
    inst._zod.processJSONSchema = (ctx, json2, params) => numberProcessor(inst, ctx, json2, params);
    inst.isFinite = true;
  },
  /* @__PURE__ */ util_exports.derived({
    minValue: (inst) => {
      const { minimum, exclusiveMinimum } = aggregateChecks(inst);
      return Math.max(minimum ?? Number.NEGATIVE_INFINITY, exclusiveMinimum ?? Number.NEGATIVE_INFINITY);
    },
    maxValue: (inst) => {
      const { maximum, exclusiveMaximum } = aggregateChecks(inst);
      return Math.min(maximum ?? Number.POSITIVE_INFINITY, exclusiveMaximum ?? Number.POSITIVE_INFINITY);
    },
    isInt: (inst) => {
      const { isInt, multipleOf } = aggregateChecks(inst);
      return !!isInt || !!multipleOf?.some(Number.isSafeInteger);
    },
    format: (inst) => aggregateChecks(inst).format ?? null
  }, {
    gt(value, params) {
      return this.check(_gt(value, params));
    },
    gte(value, params) {
      return this.check(_gte(value, params));
    },
    min(value, params) {
      return this.check(_gte(value, params));
    },
    lt(value, params) {
      return this.check(_lt(value, params));
    },
    lte(value, params) {
      return this.check(_lte(value, params));
    },
    max(value, params) {
      return this.check(_lte(value, params));
    },
    int(params) {
      return this.check(int(params));
    },
    safe(params) {
      return this.check(int(params));
    },
    positive(params) {
      return this.check(_gt(0, params));
    },
    nonnegative(params) {
      return this.check(_gte(0, params));
    },
    negative(params) {
      return this.check(_lt(0, params));
    },
    nonpositive(params) {
      return this.check(_lte(0, params));
    },
    multipleOf(value, params) {
      return this.check(_multipleOf(value, params));
    },
    step(value, params) {
      return this.check(_multipleOf(value, params));
    },
    finite() {
      return this;
    }
  })
);
function number2(params) {
  return _number(ZodNumber, params);
}
var ZodNumberFormat = /* @__PURE__ */ $constructor("ZodNumberFormat", (inst, def) => {
  $ZodNumberFormat.init(inst, def);
  ZodNumber.init(inst, def);
});
function int(params) {
  return _int(ZodNumberFormat, params);
}
function float32(params) {
  return _float32(ZodNumberFormat, params);
}
function float64(params) {
  return _float64(ZodNumberFormat, params);
}
function int32(params) {
  return _int32(ZodNumberFormat, params);
}
function uint32(params) {
  return _uint32(ZodNumberFormat, params);
}
var ZodBoolean = /* @__PURE__ */ $constructor("ZodBoolean", (inst, def) => {
  $ZodBoolean.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json2, params) => booleanProcessor(inst, ctx, json2, params);
});
function boolean2(params) {
  return _boolean(ZodBoolean, params);
}
var ZodBigInt = /* @__PURE__ */ $constructor(
  "ZodBigInt",
  (inst, def) => {
    $ZodBigInt.init(inst, def);
    ZodType.init(inst, def);
    inst._zod.processJSONSchema = (ctx, json2, params) => bigintProcessor(inst, ctx, json2, params);
  },
  /* @__PURE__ */ util_exports.derived({
    minValue: (inst) => aggregateChecks(inst).minimum ?? null,
    maxValue: (inst) => aggregateChecks(inst).maximum ?? null,
    format: (inst) => aggregateChecks(inst).format ?? null
  }, {
    gte(value, params) {
      return this.check(_gte(value, params));
    },
    min(value, params) {
      return this.check(_gte(value, params));
    },
    gt(value, params) {
      return this.check(_gt(value, params));
    },
    lt(value, params) {
      return this.check(_lt(value, params));
    },
    lte(value, params) {
      return this.check(_lte(value, params));
    },
    max(value, params) {
      return this.check(_lte(value, params));
    },
    positive(params) {
      return this.check(_gt(BigInt(0), params));
    },
    negative(params) {
      return this.check(_lt(BigInt(0), params));
    },
    nonpositive(params) {
      return this.check(_lte(BigInt(0), params));
    },
    nonnegative(params) {
      return this.check(_gte(BigInt(0), params));
    },
    multipleOf(value, params) {
      return this.check(_multipleOf(value, params));
    }
  })
);
function bigint2(params) {
  return _bigint(ZodBigInt, params);
}
var ZodBigIntFormat = /* @__PURE__ */ $constructor("ZodBigIntFormat", (inst, def) => {
  $ZodBigIntFormat.init(inst, def);
  ZodBigInt.init(inst, def);
});
function int64(params) {
  return _int64(ZodBigIntFormat, params);
}
function uint64(params) {
  return _uint64(ZodBigIntFormat, params);
}
var ZodSymbol = /* @__PURE__ */ $constructor("ZodSymbol", (inst, def) => {
  $ZodSymbol.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json2, params) => symbolProcessor(inst, ctx, json2, params);
});
function symbol(params) {
  return _symbol(ZodSymbol, params);
}
var ZodUndefined = /* @__PURE__ */ $constructor("ZodUndefined", (inst, def) => {
  $ZodUndefined.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json2, params) => undefinedProcessor(inst, ctx, json2, params);
});
function _undefined3(params) {
  return _undefined2(ZodUndefined, params);
}
var ZodNull = /* @__PURE__ */ $constructor("ZodNull", (inst, def) => {
  $ZodNull.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json2, params) => nullProcessor(inst, ctx, json2, params);
});
function _null3(params) {
  return _null2(ZodNull, params);
}
var ZodAny = /* @__PURE__ */ $constructor("ZodAny", (inst, def) => {
  $ZodAny.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json2, params) => anyProcessor(inst, ctx, json2, params);
});
function any() {
  return _any(ZodAny);
}
var ZodUnknown = /* @__PURE__ */ $constructor("ZodUnknown", (inst, def) => {
  $ZodUnknown.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json2, params) => unknownProcessor(inst, ctx, json2, params);
});
function unknown() {
  return _unknown(ZodUnknown);
}
var ZodNever = /* @__PURE__ */ $constructor("ZodNever", (inst, def) => {
  $ZodNever.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json2, params) => neverProcessor(inst, ctx, json2, params);
});
function never(params) {
  return _never(ZodNever, params);
}
var ZodVoid = /* @__PURE__ */ $constructor("ZodVoid", (inst, def) => {
  $ZodVoid.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json2, params) => voidProcessor(inst, ctx, json2, params);
});
function _void2(params) {
  return _void(ZodVoid, params);
}
var ZodDate = /* @__PURE__ */ $constructor(
  "ZodDate",
  (inst, def) => {
    $ZodDate.init(inst, def);
    ZodType.init(inst, def);
    inst._zod.processJSONSchema = (ctx, json2, params) => dateProcessor(inst, ctx, json2, params);
    inst.min = (value, params) => inst.check(_gte(value, params));
    inst.max = (value, params) => inst.check(_lte(value, params));
  },
  /* @__PURE__ */ util_exports.derived({
    minDate: (inst) => {
      const { minimum } = aggregateChecks(inst);
      return minimum ? new Date(minimum) : null;
    },
    maxDate: (inst) => {
      const { maximum } = aggregateChecks(inst);
      return maximum ? new Date(maximum) : null;
    }
  }, {})
);
function date2(params) {
  return _date(ZodDate, params);
}
var ZodArray = /* @__PURE__ */ $constructor("ZodArray", (inst, def) => {
  _ensureDefaultMemoizer();
  $ZodArray.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json2, params) => arrayProcessor(inst, ctx, json2, params);
  inst.element = def.element;
}, {
  min(n, params) {
    return this.check(_minLength(n, params));
  },
  nonempty(params) {
    return this.check(_minLength(1, params));
  },
  max(n, params) {
    return this.check(_maxLength(n, params));
  },
  length(n, params) {
    return this.check(_length(n, params));
  },
  unwrap() {
    return this.element;
  }
});
function array(element, params) {
  return _array(ZodArray, element, params);
}
function keyof(schema) {
  const shape = schema._zod.def.shape;
  return _enum2(Object.keys(shape));
}
var ZodObject = /* @__PURE__ */ $constructor("ZodObject", (inst, def) => {
  _ensureDefaultMemoizer();
  $ZodObjectJIT.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json2, params) => objectProcessor(inst, ctx, json2, params);
  util_exports.installLazyProp(inst, "shape", (self) => self._zod.def.shape, false);
}, {
  keyof() {
    return _enum2(Object.keys(this._zod.def.shape));
  },
  catchall(catchall) {
    return this.clone(util_exports.mergeDefs(this._zod.def, { catchall }));
  },
  passthrough() {
    return this.clone(util_exports.mergeDefs(this._zod.def, { catchall: unknown() }));
  },
  loose() {
    return this.clone(util_exports.mergeDefs(this._zod.def, { catchall: unknown() }));
  },
  strict() {
    return this.clone(util_exports.mergeDefs(this._zod.def, { catchall: never() }));
  },
  strip() {
    return this.clone(util_exports.mergeDefs(this._zod.def, { catchall: void 0 }));
  },
  extend(incoming) {
    return util_exports.extend(this, incoming);
  },
  safeExtend(incoming) {
    return util_exports.safeExtend(this, incoming);
  },
  merge(other) {
    return util_exports.merge(this, other);
  },
  pick(mask) {
    return util_exports.pick(this, mask);
  },
  omit(mask) {
    return util_exports.omit(this, mask);
  },
  partial(...args) {
    return util_exports.partial(ZodOptional, this, args[0]);
  },
  exactPartial(...args) {
    return util_exports.partial(ZodExactOptional, this, args[0], "exactPartial");
  },
  required(...args) {
    return util_exports.required(ZodNonOptional, this, args[0]);
  }
});
function object(shape, params) {
  const def = {
    type: "object",
    shape: shape ?? {},
    ...util_exports.normalizeParams(params)
  };
  return new ZodObject(def);
}
function strictObject(shape, params) {
  return new ZodObject({
    type: "object",
    shape,
    catchall: never(),
    ...util_exports.normalizeParams(params)
  });
}
function looseObject(shape, params) {
  return new ZodObject({
    type: "object",
    shape,
    catchall: unknown(),
    ...util_exports.normalizeParams(params)
  });
}
var ZodUnion = /* @__PURE__ */ $constructor("ZodUnion", (inst, def) => {
  $ZodUnion.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json2, params) => unionProcessor(inst, ctx, json2, params);
  inst.options = def.options;
});
function union(options, params) {
  return new ZodUnion({
    type: "union",
    options,
    ...util_exports.normalizeParams(params)
  });
}
var ZodXor = /* @__PURE__ */ $constructor("ZodXor", (inst, def) => {
  ZodUnion.init(inst, def);
  $ZodXor.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json2, params) => unionProcessor(inst, ctx, json2, params);
  inst.options = def.options;
});
function xor(options, params) {
  return new ZodXor({
    type: "union",
    options,
    inclusive: false,
    ...util_exports.normalizeParams(params)
  });
}
var ZodDiscriminatedUnion = /* @__PURE__ */ $constructor("ZodDiscriminatedUnion", (inst, def) => {
  ZodUnion.init(inst, def);
  $ZodDiscriminatedUnion.init(inst, def);
});
function discriminatedUnion(discriminator, options, params) {
  return new ZodDiscriminatedUnion({
    type: "union",
    options,
    discriminator,
    ...util_exports.normalizeParams(params)
  });
}
var ZodIntersection = /* @__PURE__ */ $constructor("ZodIntersection", (inst, def) => {
  $ZodIntersection.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json2, params) => intersectionProcessor(inst, ctx, json2, params);
});
function intersection(left, right) {
  return new ZodIntersection({
    type: "intersection",
    left,
    right
  });
}
var ZodTuple = /* @__PURE__ */ $constructor("ZodTuple", (inst, def) => {
  _ensureDefaultMemoizer();
  $ZodTuple.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json2, params) => tupleProcessor(inst, ctx, json2, params);
}, {
  rest(rest) {
    return this.clone({
      ...this._zod.def,
      rest
    });
  },
  partial() {
    const def = this._zod.def;
    if (def.checks?.length)
      throw new Error(".partial() cannot be used on tuple schemas containing refinements");
    return this.clone({
      ...def,
      items: def.items.map((item) => new ZodOptional({ type: "optional", innerType: item }))
    });
  }
});
function tuple(items, _paramsOrRest, _params) {
  const hasRest = _paramsOrRest instanceof $ZodType;
  const params = hasRest ? _params : _paramsOrRest;
  const rest = hasRest ? _paramsOrRest : null;
  return new ZodTuple({
    type: "tuple",
    items,
    rest,
    ...util_exports.normalizeParams(params)
  });
}
var ZodRecord = /* @__PURE__ */ $constructor("ZodRecord", (inst, def) => {
  _ensureDefaultMemoizer();
  $ZodRecord.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json2, params) => recordProcessor(inst, ctx, json2, params);
  inst.keyType = def.keyType;
  inst.valueType = def.valueType;
});
function record(keyType, valueType, params) {
  if (!valueType || !valueType._zod) {
    return new ZodRecord({
      type: "record",
      keyType: string2(),
      valueType: keyType,
      ...util_exports.normalizeParams(valueType)
    });
  }
  return new ZodRecord({
    type: "record",
    keyType,
    valueType,
    ...util_exports.normalizeParams(params)
  });
}
function partialRecord(keyType, valueType, params) {
  return new ZodRecord({
    type: "record",
    keyType,
    valueType,
    ...util_exports.normalizeParams(params),
    partial: true
  });
}
function looseRecord(keyType, valueType, params) {
  return new ZodRecord({
    type: "record",
    keyType,
    valueType,
    mode: "loose",
    ...util_exports.normalizeParams(params)
  });
}
var ZodMap = /* @__PURE__ */ $constructor("ZodMap", (inst, def) => {
  _ensureDefaultMemoizer();
  $ZodMap.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json2, params) => mapProcessor(inst, ctx, json2, params);
  inst.keyType = def.keyType;
  inst.valueType = def.valueType;
  inst.min = (...args) => inst.check(_minSize(...args));
  inst.nonempty = (params) => inst.check(_minSize(1, params));
  inst.max = (...args) => inst.check(_maxSize(...args));
  inst.size = (...args) => inst.check(_size(...args));
});
function map(keyType, valueType, params) {
  return new ZodMap({
    type: "map",
    keyType,
    valueType,
    ...util_exports.normalizeParams(params)
  });
}
var ZodSet = /* @__PURE__ */ $constructor("ZodSet", (inst, def) => {
  _ensureDefaultMemoizer();
  $ZodSet.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json2, params) => setProcessor(inst, ctx, json2, params);
  inst.min = (...args) => inst.check(_minSize(...args));
  inst.nonempty = (params) => inst.check(_minSize(1, params));
  inst.max = (...args) => inst.check(_maxSize(...args));
  inst.size = (...args) => inst.check(_size(...args));
});
function set(valueType, params) {
  return new ZodSet({
    type: "set",
    valueType,
    ...util_exports.normalizeParams(params)
  });
}
var ZodEnum = /* @__PURE__ */ $constructor("ZodEnum", (inst, def) => {
  $ZodEnum.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json2, params) => enumProcessor(inst, ctx, json2, params);
  inst.enum = def.entries;
  inst.options = [...inst._zod.values];
  const keys = new Set(Object.keys(def.entries));
  inst.extract = (values, params) => {
    const newEntries = {};
    for (const value of values) {
      if (keys.has(value)) {
        newEntries[value] = def.entries[value];
      } else
        throw new Error(`Key ${value} not found in enum`);
    }
    return new ZodEnum({
      ...def,
      checks: [],
      ...util_exports.normalizeParams(params),
      entries: newEntries
    });
  };
  inst.exclude = (values, params) => {
    const newEntries = { ...def.entries };
    for (const value of values) {
      if (keys.has(value)) {
        delete newEntries[value];
      } else
        throw new Error(`Key ${value} not found in enum`);
    }
    return new ZodEnum({
      ...def,
      checks: [],
      ...util_exports.normalizeParams(params),
      entries: newEntries
    });
  };
});
function _enum2(values, params) {
  const entries = Array.isArray(values) ? Object.fromEntries(values.map((v) => [v, v])) : values;
  return new ZodEnum({
    type: "enum",
    entries,
    ...util_exports.normalizeParams(params)
  });
}
function nativeEnum(entries, params) {
  return new ZodEnum({
    type: "enum",
    entries,
    ...util_exports.normalizeParams(params)
  });
}
var ZodLiteral = /* @__PURE__ */ $constructor("ZodLiteral", (inst, def) => {
  $ZodLiteral.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json2, params) => literalProcessor(inst, ctx, json2, params);
  inst.values = new Set(def.values);
  Object.defineProperty(inst, "value", {
    get() {
      if (def.values.length > 1) {
        throw new Error("This schema contains multiple valid literal values. Use `.values` instead.");
      }
      return def.values[0];
    }
  });
});
function literal(value, params) {
  return new ZodLiteral({
    type: "literal",
    values: Array.isArray(value) ? value : [value],
    ...util_exports.normalizeParams(params)
  });
}
var ZodFile = /* @__PURE__ */ $constructor("ZodFile", (inst, def) => {
  $ZodFile.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json2, params) => fileProcessor(inst, ctx, json2, params);
  inst.min = (size, params) => inst.check(_minSize(size, params));
  inst.max = (size, params) => inst.check(_maxSize(size, params));
  inst.mime = (types, params) => inst.check(_mime(Array.isArray(types) ? types : [types], params));
});
function file(params) {
  return _file(ZodFile, params);
}
var ZodTransform = /* @__PURE__ */ $constructor("ZodTransform", (inst, def) => {
  _ensureDefaultMemoizer();
  $ZodTransform.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json2, params) => transformProcessor(inst, ctx, json2, params);
  inst._zod.parse = (payload, _ctx) => {
    if (_ctx.direction === "backward") {
      throw new $ZodEncodeError(inst.constructor.name);
    }
    payload.addIssue = (issue2) => {
      if (typeof issue2 === "string") {
        payload.issues.push(util_exports.issue(issue2, payload.value, def));
      } else {
        const _issue = issue2;
        if (_issue.fatal)
          _issue.continue = false;
        _issue.code ?? (_issue.code = "custom");
        if (!("input" in _issue))
          _issue.input = payload.value;
        _issue.inst ?? (_issue.inst = inst);
        payload.issues.push(util_exports.issue(_issue));
      }
    };
    const output2 = def.transform(payload.value, payload);
    if (output2 instanceof Promise) {
      return output2.then((output3) => {
        payload.value = output3;
        return payload;
      });
    }
    payload.value = output2;
    return payload;
  };
});
function transform(fn) {
  return new ZodTransform({
    type: "transform",
    transform: fn
  });
}
var ZodOptional = /* @__PURE__ */ $constructor("ZodOptional", (inst, def) => {
  $ZodOptional.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json2, params) => optionalProcessor(inst, ctx, json2, params);
  inst.unwrap = () => inst._zod.def.innerType;
});
function optional(innerType) {
  return new ZodOptional({
    type: "optional",
    innerType
  });
}
var ZodExactOptional = /* @__PURE__ */ $constructor("ZodExactOptional", (inst, def) => {
  $ZodExactOptional.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json2, params) => optionalProcessor(inst, ctx, json2, params);
  inst.unwrap = () => inst._zod.def.innerType;
});
function exactOptional(innerType) {
  return new ZodExactOptional({
    type: "optional",
    innerType
  });
}
var ZodNullable = /* @__PURE__ */ $constructor("ZodNullable", (inst, def) => {
  $ZodNullable.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json2, params) => nullableProcessor(inst, ctx, json2, params);
  inst.unwrap = () => inst._zod.def.innerType;
});
function nullable(innerType) {
  return new ZodNullable({
    type: "nullable",
    innerType
  });
}
function nullish2(innerType) {
  return optional(nullable(innerType));
}
var ZodDefault = /* @__PURE__ */ $constructor("ZodDefault", (inst, def) => {
  $ZodDefault.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json2, params) => defaultProcessor(inst, ctx, json2, params);
  inst.unwrap = () => inst._zod.def.innerType;
  inst.removeDefault = inst.unwrap;
});
function _default2(innerType, defaultValue) {
  return new ZodDefault({
    type: "default",
    innerType,
    get defaultValue() {
      return typeof defaultValue === "function" ? defaultValue() : util_exports.shallowClone(defaultValue);
    }
  });
}
var ZodPrefault = /* @__PURE__ */ $constructor("ZodPrefault", (inst, def) => {
  $ZodPrefault.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json2, params) => prefaultProcessor(inst, ctx, json2, params);
  inst.unwrap = () => inst._zod.def.innerType;
});
function prefault(innerType, defaultValue) {
  return new ZodPrefault({
    type: "prefault",
    innerType,
    get defaultValue() {
      return typeof defaultValue === "function" ? defaultValue() : util_exports.shallowClone(defaultValue);
    }
  });
}
var ZodNonOptional = /* @__PURE__ */ $constructor("ZodNonOptional", (inst, def) => {
  $ZodNonOptional.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json2, params) => nonoptionalProcessor(inst, ctx, json2, params);
  inst.unwrap = () => inst._zod.def.innerType;
});
function nonoptional(innerType, params) {
  return new ZodNonOptional({
    type: "nonoptional",
    innerType,
    ...util_exports.normalizeParams(params)
  });
}
var ZodSuccess = /* @__PURE__ */ $constructor("ZodSuccess", (inst, def) => {
  $ZodSuccess.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json2, params) => successProcessor(inst, ctx, json2, params);
  inst.unwrap = () => inst._zod.def.innerType;
});
function success(innerType) {
  return new ZodSuccess({
    type: "success",
    innerType
  });
}
var ZodCatch = /* @__PURE__ */ $constructor("ZodCatch", (inst, def) => {
  $ZodCatch.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json2, params) => catchProcessor(inst, ctx, json2, params);
  inst.unwrap = () => inst._zod.def.innerType;
  inst.removeCatch = inst.unwrap;
});
function _catch2(innerType, catchValue) {
  return new ZodCatch({
    type: "catch",
    innerType,
    catchValue: typeof catchValue === "function" ? catchValue : util_exports.constantCatch(catchValue)
  });
}
var ZodNaN = /* @__PURE__ */ $constructor("ZodNaN", (inst, def) => {
  $ZodNaN.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json2, params) => nanProcessor(inst, ctx, json2, params);
});
function nan(params) {
  return _nan(ZodNaN, params);
}
var ZodPipe = /* @__PURE__ */ $constructor("ZodPipe", (inst, def) => {
  $ZodPipe.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json2, params) => pipeProcessor(inst, ctx, json2, params);
  inst.in = def.in;
  inst.out = def.out;
});
function pipe(in_, out) {
  return new ZodPipe({
    type: "pipe",
    in: in_,
    out
    // ...util.normalizeParams(params),
  });
}
var ZodCodec = /* @__PURE__ */ $constructor("ZodCodec", (inst, def) => {
  ZodPipe.init(inst, def);
  $ZodCodec.init(inst, def);
});
function codec(in_, out, params) {
  return new ZodCodec({
    type: "pipe",
    in: in_,
    out,
    transform: params.decode,
    reverseTransform: params.encode
  });
}
function invertCodec(codec2) {
  const def = codec2._zod.def;
  return new ZodCodec({
    type: "pipe",
    in: def.out,
    out: def.in,
    transform: def.reverseTransform,
    reverseTransform: def.transform
  });
}
var ZodPreprocess = /* @__PURE__ */ $constructor("ZodPreprocess", (inst, def) => {
  ZodPipe.init(inst, def);
  $ZodPreprocess.init(inst, def);
});
var ZodReadonly = /* @__PURE__ */ $constructor("ZodReadonly", (inst, def) => {
  $ZodReadonly.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json2, params) => readonlyProcessor(inst, ctx, json2, params);
  inst.unwrap = () => inst._zod.def.innerType;
});
function readonly(innerType) {
  return new ZodReadonly({
    type: "readonly",
    innerType
  });
}
var ZodTemplateLiteral = /* @__PURE__ */ $constructor("ZodTemplateLiteral", (inst, def) => {
  $ZodTemplateLiteral.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json2, params) => templateLiteralProcessor(inst, ctx, json2, params);
});
function templateLiteral(parts, params) {
  return new ZodTemplateLiteral({
    type: "template_literal",
    parts,
    ...util_exports.normalizeParams(params)
  });
}
var ZodLazy = /* @__PURE__ */ $constructor("ZodLazy", (inst, def) => {
  $ZodLazy.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json2, params) => lazyProcessor(inst, ctx, json2, params);
  inst.unwrap = () => inst._zod.def.getter();
});
function lazy(getter) {
  return new ZodLazy({
    type: "lazy",
    getter
  });
}
var ZodPromise = /* @__PURE__ */ $constructor("ZodPromise", (inst, def) => {
  $ZodPromise.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json2, params) => promiseProcessor(inst, ctx, json2, params);
  inst.unwrap = () => inst._zod.def.innerType;
});
function promise(innerType) {
  return new ZodPromise({
    type: "promise",
    innerType
  });
}
var ZodFunction = /* @__PURE__ */ $constructor("ZodFunction", (inst, def) => {
  $ZodFunction.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json2, params) => functionProcessor(inst, ctx, json2, params);
});
function _function(params) {
  return new ZodFunction({
    type: "function",
    input: Array.isArray(params?.input) ? tuple(params?.input) : params?.input ?? array(unknown()),
    output: params?.output ?? unknown()
  });
}
var ZodCustom = /* @__PURE__ */ $constructor("ZodCustom", (inst, def) => {
  $ZodCustom.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json2, params) => customProcessor(inst, ctx, json2, params);
});
function check(fn) {
  const ch = new $ZodCheck({
    check: "custom"
    // ...util.normalizeParams(params),
  });
  ch._zod.check = fn;
  return ch;
}
function custom(fn, _params) {
  return _custom(ZodCustom, fn ?? (() => true), _params);
}
function refine(fn, _params = {}) {
  return _refine(ZodCustom, fn, _params);
}
function superRefine(fn, params) {
  return _superRefine(fn, params);
}
var describe2 = describe;
var meta2 = meta;
var ZodInstanceOf = /* @__PURE__ */ $constructor("ZodInstanceOf", (inst, def) => {
  ZodCustom.init(inst, def);
}, {
  properties(shape, params) {
    return this.check(_properties(shape, params));
  }
});
function _instanceof(cls, params = {}) {
  const inst = new ZodInstanceOf({
    type: "custom",
    check: "custom",
    fn: (data) => data instanceof cls,
    abort: true,
    ...util_exports.normalizeParams(params)
  });
  inst._zod.bag.Class = cls;
  inst._zod.check = (payload) => {
    if (!(payload.value instanceof cls)) {
      payload.issues.push({
        code: "invalid_type",
        expected: cls.name,
        input: payload.value,
        inst,
        path: [...inst._zod.def.path ?? []]
      });
    }
  };
  return inst;
}
var stringbool = (...args) => _stringbool({
  Codec: ZodCodec,
  Boolean: ZodBoolean,
  String: ZodString
}, ...args);
function json(params) {
  const jsonSchema = lazy(() => {
    return union([string2(params), number2(), boolean2(), _null3(), array(jsonSchema), record(string2(), jsonSchema)]);
  });
  return jsonSchema;
}
function preprocess(fn, schema) {
  return new ZodPreprocess({
    type: "pipe",
    in: transform(fn),
    out: schema
  });
}

// tools/compiler/node_modules/zod/v4/classic/compat.js
var ZodIssueCode = {
  invalid_type: "invalid_type",
  too_big: "too_big",
  too_small: "too_small",
  invalid_format: "invalid_format",
  not_multiple_of: "not_multiple_of",
  unrecognized_keys: "unrecognized_keys",
  invalid_union: "invalid_union",
  invalid_key: "invalid_key",
  invalid_element: "invalid_element",
  invalid_value: "invalid_value",
  custom: "custom"
};
function setErrorMap(map2) {
  config({
    customError: map2
  });
}
function getErrorMap() {
  return config().customError;
}
var ZodFirstPartyTypeKind;
/* @__PURE__ */ (function(ZodFirstPartyTypeKind2) {
})(ZodFirstPartyTypeKind || (ZodFirstPartyTypeKind = {}));

// tools/compiler/node_modules/zod/v4/classic/iso.js
var iso_exports = {};
__export(iso_exports, {
  ZodISODate: () => ZodISODate,
  ZodISODateTime: () => ZodISODateTime,
  ZodISODuration: () => ZodISODuration,
  ZodISOTime: () => ZodISOTime,
  date: () => date3,
  datetime: () => datetime2,
  duration: () => duration2,
  time: () => time2
});
function datetime2(params) {
  return _isoDateTime(ZodISODateTime, params);
}
function date3(params) {
  return _isoDate(ZodISODate, params);
}
function time2(params) {
  return _isoTime(ZodISOTime, params);
}
function duration2(params) {
  return _isoDuration(ZodISODuration, params);
}

// tools/compiler/node_modules/zod/v4/classic/from-json-schema.js
var z = {
  ...schemas_exports2,
  ...checks_exports2,
  iso: iso_exports
};
var RECOGNIZED_KEYS = /* @__PURE__ */ new Set([
  // Schema identification
  "$schema",
  "$ref",
  "$defs",
  "definitions",
  // Core schema keywords
  "$id",
  "id",
  "$comment",
  "$anchor",
  "$vocabulary",
  "$dynamicRef",
  "$dynamicAnchor",
  // Type
  "type",
  "enum",
  "const",
  // Composition
  "anyOf",
  "oneOf",
  "allOf",
  "not",
  // Object
  "properties",
  "required",
  "additionalProperties",
  "patternProperties",
  "propertyNames",
  "minProperties",
  "maxProperties",
  // Array
  "items",
  "prefixItems",
  "additionalItems",
  "minItems",
  "maxItems",
  "uniqueItems",
  "contains",
  "minContains",
  "maxContains",
  // String
  "minLength",
  "maxLength",
  "pattern",
  "format",
  // Number
  "minimum",
  "maximum",
  "exclusiveMinimum",
  "exclusiveMaximum",
  "multipleOf",
  // Already handled metadata
  "description",
  "default",
  // Content
  "contentEncoding",
  "contentMediaType",
  "contentSchema",
  // Unsupported (error-throwing)
  "unevaluatedItems",
  "unevaluatedProperties",
  "if",
  "then",
  "else",
  "dependentSchemas",
  "dependentRequired",
  // OpenAPI
  "nullable",
  "readOnly"
]);
function detectVersion(schema, defaultTarget) {
  const $schema = schema.$schema;
  if ($schema === "https://json-schema.org/draft/2020-12/schema") {
    return "draft-2020-12";
  }
  if ($schema === "http://json-schema.org/draft-07/schema#") {
    return "draft-7";
  }
  if ($schema === "http://json-schema.org/draft-04/schema#") {
    return "draft-4";
  }
  return defaultTarget ?? "draft-2020-12";
}
function applyMinItems(items, minItems) {
  return items.map((item, index) => index < minItems ? item : item.optional());
}
function decodeJSONPointerSegment(segment) {
  return segment.replace(/~1/g, "/").replace(/~0/g, "~");
}
function resolveRef(ref, ctx) {
  if (!ref.startsWith("#")) {
    throw new Error("External $ref is not supported, only local refs (#/...) are allowed");
  }
  const path = ref.slice(1).split("/").filter(Boolean);
  if (path.length === 0) {
    return ctx.rootSchema;
  }
  const defsKey = ctx.version === "draft-2020-12" ? "$defs" : "definitions";
  if (path[0] === defsKey) {
    const key = path[1] === void 0 ? void 0 : decodeJSONPointerSegment(path[1]);
    if (!key || !ctx.defs[key]) {
      throw new Error(`Reference not found: ${ref}`);
    }
    return ctx.defs[key];
  }
  throw new Error(`Reference not found: ${ref}`);
}
function checkObjectGuards(objectSchema, guards) {
  const guard = z.transform((value) => value).check((payload) => {
    const value = payload.value;
    if (typeof value !== "object" || value === null || Array.isArray(value))
      return;
    const keys = Object.getOwnPropertyNames(value);
    if (guards.minProperties !== void 0 && keys.length < guards.minProperties) {
      payload.issues.push({
        origin: "object",
        code: "too_small",
        minimum: guards.minProperties,
        inclusive: true,
        message: `Too small: expected object to have >=${guards.minProperties} properties`,
        input: value,
        inst: objectSchema,
        continue: true
      });
    }
    if (guards.maxProperties !== void 0 && keys.length > guards.maxProperties) {
      payload.issues.push({
        origin: "object",
        code: "too_big",
        maximum: guards.maxProperties,
        inclusive: true,
        message: `Too big: expected object to have <=${guards.maxProperties} properties`,
        input: value,
        inst: objectSchema,
        continue: true
      });
    }
    if (guards.keySchema) {
      for (const key of keys) {
        const result = guards.keySchema.safeParse(key);
        if (result.success)
          continue;
        payload.issues.push({
          code: "invalid_key",
          origin: "record",
          issues: result.error.issues,
          input: key,
          path: [key],
          continue: true
        });
      }
    }
  });
  return guard.pipe(objectSchema);
}
function canonicalKey(value, seen) {
  if (value === null)
    return "z";
  const type = typeof value;
  if (type !== "object") {
    if (type === "number" && Number.isNaN(value))
      return null;
    const raw = String(value);
    return `${type[0]}${raw.length}:${raw}`;
  }
  if (seen.has(value))
    return null;
  seen.add(value);
  try {
    if (Array.isArray(value)) {
      const parts2 = [];
      for (const item of value) {
        const key = canonicalKey(item, seen);
        if (key === null)
          return null;
        parts2.push(key);
      }
      return `a${parts2.length}:[${parts2.join(",")}]`;
    }
    const keys = Object.keys(value).sort();
    const parts = [];
    for (const k of keys) {
      const key = canonicalKey(value[k], seen);
      if (key === null)
        return null;
      parts.push(`${k.length}:${k}=${key}`);
    }
    return `o${parts.length}:{${parts.join(",")}}`;
  } finally {
    seen.delete(value);
  }
}
var SCHEMA_KEYWORDS = /* @__PURE__ */ new Set([
  "items",
  "prefixItems",
  "additionalItems",
  "additionalProperties",
  "contains",
  "propertyNames",
  "not",
  "if",
  "then",
  "else",
  "allOf",
  "anyOf",
  "oneOf",
  "unevaluatedItems",
  "unevaluatedProperties",
  "contentSchema"
]);
var SCHEMA_MAP_KEYWORDS = /* @__PURE__ */ new Set([
  "properties",
  "patternProperties",
  "dependentSchemas",
  "dependencies",
  "$defs",
  "definitions"
]);
function containsRef(value) {
  if (typeof value !== "object" || value === null)
    return false;
  if (Array.isArray(value))
    return value.some(containsRef);
  if (typeof value.$ref === "string")
    return true;
  return Object.entries(value).some(([key, sub]) => {
    if (SCHEMA_KEYWORDS.has(key))
      return containsRef(sub);
    if (!SCHEMA_MAP_KEYWORDS.has(key) || typeof sub !== "object" || sub === null)
      return false;
    return Object.values(sub).some(containsRef);
  });
}
function plural(n) {
  return n === 1 ? "element" : "elements";
}
function checkArrayGuards(arraySchema, guards) {
  const guard = z.transform((value) => value).check((payload) => {
    const items = payload.value;
    if (!Array.isArray(items))
      return;
    if (guards.uniqueItems === true) {
      const firstSeen = /* @__PURE__ */ new Map();
      for (let i = 0; i < items.length; i++) {
        const key = canonicalKey(items[i], /* @__PURE__ */ new Set());
        if (key === null)
          continue;
        const first = firstSeen.get(key);
        if (first === void 0) {
          firstSeen.set(key, i);
          continue;
        }
        payload.issues.push({
          code: "custom",
          message: `Array items must be unique: element at index ${i} duplicates the one at index ${first}`,
          input: items,
          path: [i],
          continue: true
        });
      }
    }
    if (guards.containsSchema) {
      const minContains = guards.minContains ?? 1;
      const ceiling = guards.maxContains !== void 0 ? guards.maxContains + 1 : Number.POSITIVE_INFINITY;
      let matches = 0;
      for (const item of items) {
        if (guards.containsSchema.safeParse(item).success && ++matches >= ceiling)
          break;
      }
      if (matches < minContains) {
        payload.issues.push({
          code: "custom",
          message: `Array must contain at least ${minContains} matching ${plural(minContains)}; found ${matches}`,
          input: items,
          continue: true
        });
      }
      if (guards.maxContains !== void 0 && matches > guards.maxContains) {
        payload.issues.push({
          code: "custom",
          message: `Array must contain at most ${guards.maxContains} matching ${plural(guards.maxContains)}`,
          input: items,
          continue: true
        });
      }
    }
  });
  return guard.pipe(arraySchema);
}
function getTupleRest(restSchema, ctx) {
  if (restSchema === false) {
    return void 0;
  }
  if (restSchema === void 0 || restSchema === true) {
    return z.any();
  }
  return convertSchema(restSchema, ctx);
}
var fullTime = /^(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/;
function convertBaseSchema(schema, ctx) {
  if (schema.not !== void 0) {
    if (typeof schema.not === "object" && Object.keys(schema.not).length === 0) {
      return z.never();
    }
    throw new Error("not is not supported in Zod (except { not: {} } for never)");
  }
  if (schema.unevaluatedItems !== void 0) {
    throw new Error("unevaluatedItems is not supported");
  }
  if (schema.unevaluatedProperties !== void 0) {
    throw new Error("unevaluatedProperties is not supported");
  }
  if (schema.if !== void 0 || schema.then !== void 0 || schema.else !== void 0) {
    throw new Error("Conditional schemas (if/then/else) are not supported");
  }
  if (schema.dependentSchemas !== void 0 || schema.dependentRequired !== void 0) {
    throw new Error("dependentSchemas and dependentRequired are not supported");
  }
  if (schema.$ref) {
    const refPath = schema.$ref;
    if (ctx.refs.has(refPath)) {
      return ctx.refs.get(refPath);
    }
    if (ctx.processing.has(refPath)) {
      return z.lazy(() => {
        if (!ctx.refs.has(refPath)) {
          throw new Error(`Circular reference not resolved: ${refPath}`);
        }
        return ctx.refs.get(refPath);
      });
    }
    ctx.processing.add(refPath);
    const resolved = resolveRef(refPath, ctx);
    const zodSchema2 = convertSchema(resolved, ctx);
    ctx.refs.set(refPath, zodSchema2);
    ctx.processing.delete(refPath);
    return zodSchema2;
  }
  if (schema.enum !== void 0) {
    const enumValues = schema.enum;
    if (ctx.version === "openapi-3.0" && schema.nullable === true && enumValues.length === 1 && enumValues[0] === null) {
      return z.null();
    }
    if (enumValues.length === 0) {
      return z.never();
    }
    if (enumValues.length === 1) {
      return z.literal(enumValues[0]);
    }
    if (enumValues.every((v) => typeof v === "string")) {
      return z.enum(enumValues);
    }
    const literalSchemas = enumValues.map((v) => z.literal(v));
    if (literalSchemas.length < 2) {
      return literalSchemas[0];
    }
    return z.union([literalSchemas[0], literalSchemas[1], ...literalSchemas.slice(2)]);
  }
  if (schema.const !== void 0) {
    return z.literal(schema.const);
  }
  const type = schema.type;
  if (Array.isArray(type)) {
    const typeSchemas = type.map((t) => {
      const typeSchema = { ...schema, type: t };
      return convertBaseSchema(typeSchema, ctx);
    });
    if (typeSchemas.length === 0) {
      return z.never();
    }
    if (typeSchemas.length === 1) {
      return typeSchemas[0];
    }
    return z.union(typeSchemas);
  }
  if (!type) {
    return z.any();
  }
  let zodSchema;
  switch (type) {
    case "string": {
      let stringSchema = z.string();
      if (schema.format) {
        const format = schema.format;
        if (format === "email") {
          stringSchema = stringSchema.check(z.email());
        } else if (format === "uri" || format === "uri-reference") {
          stringSchema = stringSchema.check(z.url());
        } else if (format === "uuid" || format === "guid") {
          stringSchema = stringSchema.check(z.uuid());
        } else if (format === "date-time") {
          stringSchema = stringSchema.check(z.iso.datetime({ offset: true }));
        } else if (format === "date") {
          stringSchema = stringSchema.check(z.iso.date());
        } else if (format === "time") {
          stringSchema = stringSchema.check(z.regex(fullTime));
        } else if (format === "duration") {
          stringSchema = stringSchema.check(z.iso.duration());
        } else if (format === "hostname") {
          stringSchema = stringSchema.check(z.hostname());
        } else if (format === "ipv4") {
          stringSchema = stringSchema.check(z.ipv4());
        } else if (format === "ipv6") {
          stringSchema = stringSchema.check(z.ipv6());
        } else if (format === "mac") {
          stringSchema = stringSchema.check(z.mac());
        } else if (format === "cidr") {
          stringSchema = stringSchema.check(z.cidrv4());
        } else if (format === "cidr-v6") {
          stringSchema = stringSchema.check(z.cidrv6());
        } else if (format === "base64") {
          stringSchema = stringSchema.check(z.base64());
        } else if (format === "base64url") {
          stringSchema = stringSchema.check(z.base64url());
        } else if (format === "e164") {
          stringSchema = stringSchema.check(z.e164());
        } else if (format === "credit_card") {
          stringSchema = stringSchema.check(z.creditCard());
        } else if (format === "iban") {
          stringSchema = stringSchema.check(z.iban());
        } else if (format === "jwt") {
          stringSchema = stringSchema.check(z.jwt());
        } else if (format === "emoji") {
          stringSchema = stringSchema.check(z.emoji());
        } else if (format === "nanoid") {
          stringSchema = stringSchema.check(z.nanoid());
        } else if (format === "cuid") {
          stringSchema = stringSchema.check(z.cuid());
        } else if (format === "cuid2") {
          stringSchema = stringSchema.check(z.cuid2());
        } else if (format === "ulid") {
          stringSchema = stringSchema.check(z.ulid());
        } else if (format === "xid") {
          stringSchema = stringSchema.check(z.xid());
        } else if (format === "ksuid") {
          stringSchema = stringSchema.check(z.ksuid());
        }
      }
      if (typeof schema.minLength === "number") {
        stringSchema = stringSchema.min(schema.minLength);
      }
      if (typeof schema.maxLength === "number") {
        stringSchema = stringSchema.max(schema.maxLength);
      }
      if (schema.pattern) {
        stringSchema = stringSchema.regex(new RegExp(schema.pattern));
      }
      zodSchema = stringSchema;
      break;
    }
    case "number":
    case "integer": {
      let numberSchema = type === "integer" ? z.number().int() : z.number();
      if (typeof schema.minimum === "number" && schema.exclusiveMinimum !== true) {
        numberSchema = numberSchema.min(schema.minimum);
      }
      if (typeof schema.maximum === "number" && schema.exclusiveMaximum !== true) {
        numberSchema = numberSchema.max(schema.maximum);
      }
      if (typeof schema.exclusiveMinimum === "number") {
        numberSchema = numberSchema.gt(schema.exclusiveMinimum);
      } else if (schema.exclusiveMinimum === true && typeof schema.minimum === "number") {
        numberSchema = numberSchema.gt(schema.minimum);
      }
      if (typeof schema.exclusiveMaximum === "number") {
        numberSchema = numberSchema.lt(schema.exclusiveMaximum);
      } else if (schema.exclusiveMaximum === true && typeof schema.maximum === "number") {
        numberSchema = numberSchema.lt(schema.maximum);
      }
      if (typeof schema.multipleOf === "number") {
        numberSchema = numberSchema.multipleOf(schema.multipleOf);
      }
      zodSchema = numberSchema;
      break;
    }
    case "boolean": {
      zodSchema = z.boolean();
      break;
    }
    case "null": {
      zodSchema = z.null();
      break;
    }
    case "object": {
      const shape = {};
      const properties = schema.properties || {};
      const requiredSet = new Set(schema.required || []);
      const additionalSchema = typeof schema.additionalProperties === "object" ? convertSchema(schema.additionalProperties, ctx) : void 0;
      for (const [key, propSchema] of Object.entries(properties)) {
        const propZodSchema = convertSchema(propSchema, ctx);
        assignProp(shape, key, requiredSet.has(key) ? propZodSchema : propZodSchema.optional());
      }
      if (schema.patternProperties) {
        const patternProps = schema.patternProperties;
        const patternKeys = Object.keys(patternProps);
        const looseRecords = [];
        for (const pattern of patternKeys) {
          const patternValue = convertSchema(patternProps[pattern], ctx);
          const keySchema = z.string().regex(new RegExp(pattern));
          looseRecords.push(z.looseRecord(keySchema, patternValue));
        }
        const schemasToIntersect = [];
        if (Object.keys(shape).length > 0) {
          schemasToIntersect.push(z.object(shape).passthrough());
        }
        schemasToIntersect.push(...looseRecords);
        if (schemasToIntersect.length === 0) {
          zodSchema = z.object({}).passthrough();
        } else if (schemasToIntersect.length === 1) {
          zodSchema = schemasToIntersect[0];
        } else {
          let result = z.intersection(schemasToIntersect[0], schemasToIntersect[1]);
          for (let i = 2; i < schemasToIntersect.length; i++) {
            result = z.intersection(result, schemasToIntersect[i]);
          }
          zodSchema = result;
        }
        if (schema.additionalProperties === false) {
          const propertyKeys = Object.keys(shape);
          const patterns = patternKeys.map((p) => new RegExp(p));
          const basePatternSchema = zodSchema;
          zodSchema = zodSchema.check((payload) => {
            if (!isPlainObject(payload.value))
              return;
            const unrecognized = [];
            for (const key of Object.keys(payload.value)) {
              if (propertyKeys.includes(key))
                continue;
              if (patterns.some((regex) => regex.test(key)))
                continue;
              unrecognized.push(key);
            }
            if (unrecognized.length) {
              payload.issues.push({
                code: "unrecognized_keys",
                keys: unrecognized,
                input: payload.value,
                inst: basePatternSchema
              });
            }
          });
        }
      } else {
        const objectSchema = z.object(shape);
        if (schema.additionalProperties === false) {
          zodSchema = objectSchema.strict();
        } else if (additionalSchema) {
          zodSchema = objectSchema.catchall(additionalSchema);
        } else {
          zodSchema = objectSchema.passthrough();
        }
      }
      const hasKeyGuard = schema.propertyNames !== void 0 && schema.propertyNames !== true;
      const minProperties = typeof schema.minProperties === "number" ? schema.minProperties : void 0;
      const maxProperties = typeof schema.maxProperties === "number" ? schema.maxProperties : void 0;
      if (hasKeyGuard || minProperties !== void 0 || maxProperties !== void 0) {
        let keySchema;
        if (hasKeyGuard) {
          const keyJSONSchema = typeof schema.propertyNames === "object" && schema.propertyNames.type === void 0 ? { type: "string", ...schema.propertyNames } : schema.propertyNames;
          keySchema = convertSchema(keyJSONSchema, ctx);
        }
        zodSchema = checkObjectGuards(zodSchema, { keySchema, minProperties, maxProperties });
      }
      break;
    }
    case "array": {
      const prefixItems = schema.prefixItems;
      const items = schema.items;
      if (prefixItems && Array.isArray(prefixItems)) {
        const minItems = typeof schema.minItems === "number" ? schema.minItems : 0;
        const tupleItems = prefixItems.map((item) => convertSchema(item, ctx));
        const positionalItems = applyMinItems(tupleItems, minItems);
        const rest = !Array.isArray(items) ? getTupleRest(items, ctx) : void 0;
        const tupleSchema = z.tuple(positionalItems);
        zodSchema = rest ? tupleSchema.rest(rest) : tupleSchema;
        if (typeof schema.minItems === "number") {
          zodSchema = zodSchema.check(z.minLength(schema.minItems));
        }
        if (typeof schema.maxItems === "number") {
          zodSchema = zodSchema.check(z.maxLength(schema.maxItems));
        }
      } else if (Array.isArray(items)) {
        const minItems = typeof schema.minItems === "number" ? schema.minItems : 0;
        const tupleItems = items.map((item) => convertSchema(item, ctx));
        const positionalItems = applyMinItems(tupleItems, minItems);
        const rest = getTupleRest(schema.additionalItems, ctx);
        const tupleSchema = z.tuple(positionalItems);
        zodSchema = rest ? tupleSchema.rest(rest) : tupleSchema;
        if (typeof schema.minItems === "number") {
          zodSchema = zodSchema.check(z.minLength(schema.minItems));
        }
        if (typeof schema.maxItems === "number") {
          zodSchema = zodSchema.check(z.maxLength(schema.maxItems));
        }
      } else if (items !== void 0) {
        const element = convertSchema(items, ctx);
        let arraySchema = z.array(element);
        if (typeof schema.minItems === "number") {
          arraySchema = arraySchema.min(schema.minItems);
        }
        if (typeof schema.maxItems === "number") {
          arraySchema = arraySchema.max(schema.maxItems);
        }
        zodSchema = arraySchema;
      } else {
        zodSchema = z.array(z.any());
      }
      if (schema.uniqueItems === true || schema.contains !== void 0) {
        zodSchema = checkArrayGuards(zodSchema, {
          uniqueItems: schema.uniqueItems === true,
          containsSchema: schema.contains !== void 0 ? convertSchema(schema.contains, ctx) : void 0,
          minContains: typeof schema.minContains === "number" ? schema.minContains : void 0,
          maxContains: typeof schema.maxContains === "number" ? schema.maxContains : void 0
        });
      }
      break;
    }
    default:
      throw new Error(`Unsupported type: ${type}`);
  }
  return zodSchema;
}
function convertSchema(schema, ctx) {
  if (typeof schema === "boolean") {
    return schema ? z.any() : z.never();
  }
  let baseSchema = convertBaseSchema(schema, ctx);
  const hasExplicitType = schema.type || schema.enum !== void 0 || schema.const !== void 0;
  if (schema.anyOf && Array.isArray(schema.anyOf)) {
    const options = schema.anyOf.map((s) => convertSchema(s, ctx));
    const anyOfUnion = z.union(options);
    baseSchema = hasExplicitType ? z.intersection(baseSchema, anyOfUnion) : anyOfUnion;
  }
  if (schema.oneOf && Array.isArray(schema.oneOf)) {
    const options = schema.oneOf.map((s) => convertSchema(s, ctx));
    const oneOfUnion = z.xor(options);
    baseSchema = hasExplicitType ? z.intersection(baseSchema, oneOfUnion) : oneOfUnion;
  }
  if (schema.allOf && Array.isArray(schema.allOf)) {
    if (schema.allOf.length === 0) {
      baseSchema = hasExplicitType ? baseSchema : z.any();
    } else {
      let result = hasExplicitType ? baseSchema : convertSchema(schema.allOf[0], ctx);
      const startIdx = hasExplicitType ? 0 : 1;
      for (let i = startIdx; i < schema.allOf.length; i++) {
        result = z.intersection(result, convertSchema(schema.allOf[i], ctx));
      }
      baseSchema = result;
    }
  }
  if (schema.nullable === true && ctx.version === "openapi-3.0") {
    baseSchema = z.nullable(baseSchema);
  }
  if (schema.readOnly === true) {
    baseSchema = z.readonly(baseSchema);
  }
  if (schema.default !== void 0) {
    baseSchema = baseSchema.default(schema.default);
  }
  const extraMeta = {};
  const coreMetadataKeys = ["$id", "id", "$comment", "$anchor", "$vocabulary", "$dynamicRef", "$dynamicAnchor"];
  for (const key of coreMetadataKeys) {
    if (key in schema) {
      extraMeta[key] = schema[key];
    }
  }
  const contentMetadataKeys = ["contentEncoding", "contentMediaType", "contentSchema"];
  for (const key of contentMetadataKeys) {
    if (key in schema) {
      extraMeta[key] = schema[key];
    }
  }
  if (schema.type === "object" && schema.$ref === void 0) {
    if (schema.propertyNames !== void 0 && !containsRef(schema.propertyNames)) {
      extraMeta.propertyNames = schema.propertyNames;
    }
    for (const key of ["minProperties", "maxProperties"]) {
      if (schema[key] !== void 0)
        extraMeta[key] = schema[key];
    }
  }
  if (schema.type === "array" && schema.$ref === void 0) {
    if (schema.contains !== void 0 && !containsRef(schema.contains)) {
      extraMeta.contains = schema.contains;
    }
    for (const key of ["uniqueItems", "minContains", "maxContains"]) {
      if (schema[key] !== void 0)
        extraMeta[key] = schema[key];
    }
  }
  for (const key of Object.keys(schema)) {
    if (!RECOGNIZED_KEYS.has(key)) {
      assignProp(extraMeta, key, schema[key]);
    }
  }
  if (Object.keys(extraMeta).length > 0) {
    ctx.registry.add(baseSchema, extraMeta);
  }
  if (schema.description) {
    baseSchema = baseSchema.describe(schema.description);
  }
  return baseSchema;
}
function fromJSONSchema(schema, params) {
  if (typeof schema === "boolean") {
    return schema ? z.any() : z.never();
  }
  let normalized;
  try {
    normalized = JSON.parse(JSON.stringify(schema));
  } catch {
    throw new Error("fromJSONSchema input is not valid JSON (possibly cyclic); use $defs/$ref for recursive schemas");
  }
  const version2 = detectVersion(normalized, params?.defaultTarget);
  const defs = normalized.$defs || normalized.definitions || {};
  const ctx = {
    version: version2,
    defs,
    refs: /* @__PURE__ */ new Map(),
    processing: /* @__PURE__ */ new Set(),
    rootSchema: normalized,
    registry: params?.registry ?? globalRegistry
  };
  return convertSchema(normalized, ctx);
}

// tools/compiler/node_modules/zod/v4/core/visit.js
var RESOLVING = /* @__PURE__ */ Symbol("z.visit/resolving");
function visit(schema, fnOrHandlers) {
  const fn = typeof fnOrHandlers === "function" ? fnOrHandlers : (node2, rewritten) => {
    const h = fnOrHandlers[node2._zod.def.type];
    return h ? h(node2, rewritten) : node2;
  };
  const cache3 = /* @__PURE__ */ new Map();
  function run(s) {
    const cached2 = cache3.get(s);
    if (cached2 === RESOLVING) {
      return new $ZodLazy({
        type: "lazy",
        getter: () => cache3.get(s)
      });
    }
    if (cached2 !== void 0)
      return cached2;
    cache3.set(s, RESOLVING);
    const inner = mapInner(s);
    const mapped = fn(inner, inner !== s);
    cache3.set(s, mapped);
    return mapped;
  }
  function mapInner(s) {
    const def = s._zod.def;
    const kind = def.type;
    switch (kind) {
      case "object": {
        const oldShape = def.shape;
        const keys = Object.keys(oldShape);
        let changed = false;
        const newShape = {};
        for (const k of keys) {
          const mapped = run(oldShape[k]);
          if (mapped !== oldShape[k])
            changed = true;
          newShape[k] = mapped;
        }
        let newCatchall = def.catchall;
        if (def.catchall) {
          newCatchall = run(def.catchall);
          if (newCatchall !== def.catchall)
            changed = true;
        }
        return changed ? clone(s, { ...def, shape: newShape, catchall: newCatchall }) : s;
      }
      case "array": {
        const mapped = run(def.element);
        return mapped === def.element ? s : clone(s, { ...def, element: mapped });
      }
      case "tuple": {
        const oldItems = def.items;
        let changed = false;
        const newItems = [];
        for (const item of oldItems) {
          const mapped = run(item);
          if (mapped !== item)
            changed = true;
          newItems.push(mapped);
        }
        let newRest = def.rest;
        if (def.rest) {
          newRest = run(def.rest);
          if (newRest !== def.rest)
            changed = true;
        }
        return changed ? clone(s, { ...def, items: newItems, rest: newRest }) : s;
      }
      case "record":
      case "map": {
        const newKey = run(def.keyType);
        const newVal = run(def.valueType);
        return newKey === def.keyType && newVal === def.valueType ? s : clone(s, { ...def, keyType: newKey, valueType: newVal });
      }
      case "set": {
        const newVal = run(def.valueType);
        return newVal === def.valueType ? s : clone(s, { ...def, valueType: newVal });
      }
      case "union": {
        const oldOptions = def.options;
        let changed = false;
        const newOptions = [];
        for (const opt of oldOptions) {
          const mapped = run(opt);
          if (mapped !== opt)
            changed = true;
          newOptions.push(mapped);
        }
        return changed ? clone(s, { ...def, options: newOptions }) : s;
      }
      case "intersection": {
        const newLeft = run(def.left);
        const newRight = run(def.right);
        return newLeft === def.left && newRight === def.right ? s : clone(s, { ...def, left: newLeft, right: newRight });
      }
      case "optional":
      case "nullable":
      case "default":
      case "prefault":
      case "catch":
      case "readonly":
      case "nonoptional":
      case "promise":
      case "success": {
        const newInner = run(def.innerType);
        return newInner === def.innerType ? s : clone(s, { ...def, innerType: newInner });
      }
      case "pipe": {
        const newIn = run(def.in);
        const newOut = run(def.out);
        return newIn === def.in && newOut === def.out ? s : clone(s, { ...def, in: newIn, out: newOut });
      }
      case "function": {
        const newInput = run(def.input);
        const newOutput = run(def.output);
        return newInput === def.input && newOutput === def.output ? s : clone(s, { ...def, input: newInput, output: newOutput });
      }
      case "lazy": {
        const original = def.getter;
        const { _cachedInner, ...rest } = def;
        return clone(s, { ...rest, getter: () => run(original()) });
      }
      // A leaf by choice: `parts` are regex fragments, not data positions.
      case "template_literal":
      // Leaves.
      case "string":
      case "number":
      case "int":
      case "boolean":
      case "bigint":
      case "symbol":
      case "undefined":
      case "null":
      case "void":
      case "never":
      case "any":
      case "unknown":
      case "date":
      case "nan":
      case "enum":
      case "literal":
      case "file":
      case "transform":
      case "custom":
        return s;
      default: {
        kind;
        return s;
      }
    }
  }
  return run(schema);
}

// tools/compiler/node_modules/zod/v4/classic/deep-partial.js
function deepPartial(schema) {
  return visit(schema, {
    object: (s) => s.partial(),
    // Every partialed option now admits `undefined`, which the constructor rejects as a duplicate.
    union: (s) => {
      const def = s._zod.def;
      return def.discriminator === void 0 ? s : union(def.options);
    }
  });
}

// tools/compiler/node_modules/zod/v4/classic/in-out.js
function withChecks(side, checks) {
  if (!checks?.length)
    return side;
  const def = side._zod.def;
  return clone(side, mergeDefs(def, { checks: [...def.checks ?? [], ...checks] }), { parent: true });
}
function outSide(def) {
  return withChecks(def.out, def.checks);
}
function inSide(def) {
  return def.in._zod.traits.has("$ZodTransform") ? outSide(def) : def.in;
}
function input(schema) {
  return visit(schema, {
    pipe: (s) => inSide(s._zod.def),
    // A default value belongs to the output side, so a rewritten inner type leaves it stranded. `.default()` widens the declared input type with `undefined`, and `optional` is what carries that across.
    default: (s, rewritten) => rewritten ? optional(s._zod.def.innerType) : s,
    // A catch value is output-side too, but `.catch()` leaves the declared input type alone, so the inner schema stands on its own.
    catch: (s, rewritten) => rewritten ? s._zod.def.innerType : s
  });
}
function output(schema) {
  return visit(schema, {
    pipe: (s) => outSide(s._zod.def),
    // A prefault value is fed through the schema, which makes it input-side, so a rewritten inner type leaves it stranded.
    prefault: (s, rewritten) => rewritten ? s._zod.def.innerType : s
  });
}

// tools/compiler/node_modules/zod/v4/classic/coerce.js
var coerce_exports = {};
__export(coerce_exports, {
  bigint: () => bigint3,
  boolean: () => boolean3,
  date: () => date4,
  number: () => number3,
  string: () => string3
});
function string3(params) {
  return _coercedString(ZodString, params);
}
function number3(params) {
  return _coercedNumber(ZodNumber, params);
}
function boolean3(params) {
  return _coercedBoolean(ZodBoolean, params);
}
function bigint3(params) {
  return _coercedBigint(ZodBigInt, params);
}
function date4(params) {
  return _coercedDate(ZodDate, params);
}

// .cache/idv7lol/packages/theme-schema/src/primitives.ts
var IdSchema = external_exports.string().regex(
  /^[a-z][a-z0-9-]{0,47}$/,
  'must be kebab-case (a-z, 0-9, "-"), start with a letter, max 48 chars'
);
var SemverSchema = external_exports.string().regex(/^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/, "must be a semantic version like 1.2.0");
var ColorLiteralSchema = external_exports.string().regex(
  /^(#([0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})|rgba?\([^)]*\)|hsla?\([^)]*\)|transparent)$/,
  'must be a hex colour (#rgb, #rrggbb, #rrggbbaa), rgb()/hsl() or "transparent"'
);
var ColorTokenSchema = external_exports.string().regex(/^\$[a-z][a-z0-9-]*$/, 'palette tokens are written "$name"');
var COLOR_MESSAGE = 'must be a hex colour (#rgb, #rrggbb, #rrggbbaa), rgb()/hsl(), "transparent" or a palette token "$name"';
var ColorSchema = external_exports.union([ColorLiteralSchema, ColorTokenSchema], {
  error: COLOR_MESSAGE
});
var GradientStopSchema = external_exports.object({
  offset: external_exports.number().min(0).max(1),
  color: ColorSchema
});
var GradientSchema = external_exports.object({
  type: external_exports.enum(["linear", "radial", "conic"]),
  /** Angle in degrees for linear/conic gradients (0 = left to right, 90 = top to bottom). */
  angle: external_exports.number().default(0),
  stops: external_exports.array(GradientStopSchema).min(2)
});
var FillSchema = external_exports.union([ColorSchema, GradientSchema], {
  error: 'must be a colour, a palette token "$name" or a gradient object'
});
var StrokeSchema = external_exports.object({
  color: ColorSchema,
  width: external_exports.number().min(0).default(1),
  cap: external_exports.enum(["butt", "round", "square"]).default("butt"),
  dash: external_exports.array(external_exports.number().min(0)).optional()
});
var ShadowSchema = external_exports.object({
  color: ColorSchema,
  blur: external_exports.number().min(0).default(0),
  offsetX: external_exports.number().default(0),
  offsetY: external_exports.number().default(0)
});
var RectSchema = external_exports.object({
  x: external_exports.number(),
  y: external_exports.number(),
  width: external_exports.number().positive(),
  height: external_exports.number().positive()
});
var PointSchema = external_exports.object({ x: external_exports.number(), y: external_exports.number() });
var AnchorSchema = external_exports.enum([
  "top-left",
  "top",
  "top-right",
  "left",
  "center",
  "right",
  "bottom-left",
  "bottom",
  "bottom-right"
]);
var TextAlignSchema = external_exports.enum(["left", "center", "right"]);
var TextBaselineSchema = external_exports.enum(["top", "middle", "bottom", "alphabetic"]);
var EasingSchema = external_exports.enum([
  "linear",
  "ease-in",
  "ease-out",
  "ease-in-out",
  "ease-in-cubic",
  "ease-out-cubic",
  "ease-in-out-cubic",
  "ease-out-back",
  "ease-out-elastic",
  "ease-out-bounce",
  "step"
]);
var TextStyleSchema = external_exports.object({
  font: IdSchema.default("default"),
  size: external_exports.number().positive().default(24),
  weight: external_exports.enum(["light", "regular", "medium", "bold"]).default("regular"),
  color: ColorSchema.default("$text"),
  align: TextAlignSchema.default("left"),
  baseline: TextBaselineSchema.default("alphabetic"),
  letterSpacing: external_exports.number().default(0),
  uppercase: external_exports.boolean().default(false),
  /**
   * A named text style of the theme (`textStyles`) this one follows: its font, size, weight,
   * colour, spacing and capitals come from there; alignment and baseline stay this one's.
   */
  use: IdSchema.optional()
});
var NamedTextStyleSchema = external_exports.object({
  name: external_exports.string().min(1).max(48),
  font: IdSchema.default("default"),
  size: external_exports.number().positive().default(24),
  weight: external_exports.enum(["light", "regular", "medium", "bold"]).default("regular"),
  color: ColorSchema.default("$text"),
  letterSpacing: external_exports.number().default(0),
  uppercase: external_exports.boolean().default(false)
});
var NumberFormatSchema = external_exports.string().max(32).default("0");

// .cache/idv7lol/packages/vehicle-signals/src/units.ts
var U = (id, dimension, symbol2, factor = 1, offset = 0) => ({
  id,
  dimension,
  symbol: symbol2,
  factor,
  offset
});
var UNITS = {
  none: U("none", "none", ""),
  kmh: U("kmh", "speed", "km/h"),
  mph: U("mph", "speed", "mph", 0.621371192),
  rpm: U("rpm", "rotation", "rpm"),
  celsius: U("celsius", "temperature", "\xB0C"),
  fahrenheit: U("fahrenheit", "temperature", "\xB0F", 1.8, 32),
  bar: U("bar", "pressure", "bar"),
  psi: U("psi", "pressure", "psi", 14.5037738),
  kpa: U("kpa", "pressure", "kPa", 100),
  volt: U("volt", "voltage", "V"),
  ampere: U("ampere", "current", "A"),
  kw: U("kw", "power", "kW"),
  hp: U("hp", "power", "hp", 1.34102209),
  nm: U("nm", "torque", "Nm"),
  percent: U("percent", "ratio", "%"),
  km: U("km", "distance", "km"),
  mi: U("mi", "distance", "mi", 0.621371192),
  m: U("m", "distance", "m", 1e3),
  liter: U("liter", "volume", "l"),
  gallon_us: U("gallon_us", "volume", "gal", 0.264172052),
  l_100km: U("l_100km", "consumption", "l/100km"),
  // mpg is the inverse of l/100km; handled specially in convert().
  mpg_us: U("mpg_us", "consumption", "mpg", 235.214583),
  kwh_100km: U("kwh_100km", "consumption", "kWh/100km"),
  g: U("g", "acceleration", "g"),
  ms2: U("ms2", "acceleration", "m/s\xB2", 9.80665),
  deg: U("deg", "angle", "\xB0"),
  seconds: U("seconds", "time", "s"),
  minutes: U("minutes", "time", "min", 1 / 60),
  hours: U("hours", "time", "h", 1 / 3600)
};
function unitSymbol(id) {
  return UNITS[id].symbol;
}
function sameDimension(a, b) {
  return UNITS[a].dimension === UNITS[b].dimension;
}
function convert(value, from, to) {
  if (from === to) return value;
  const a = UNITS[from];
  const b = UNITS[to];
  if (a.dimension !== b.dimension) {
    throw new Error(`Cannot convert ${from} (${a.dimension}) to ${to} (${b.dimension})`);
  }
  if (a.dimension === "consumption") {
    const toCanonical = from === "mpg_us" ? value === 0 ? 0 : a.factor / value : value;
    if (to === "mpg_us") return toCanonical === 0 ? 0 : b.factor / toCanonical;
    return toCanonical;
  }
  const canonical = (value - a.offset) / a.factor;
  return canonical * b.factor + b.offset;
}

// .cache/idv7lol/packages/vehicle-signals/src/catalog.ts
var S = (def) => def;
var SIGNALS = [
  // Vehicle
  S({
    id: "vehicle.speed",
    name: "Vehicle speed",
    group: "Vehicle",
    kind: "number",
    unit: "kmh",
    min: 0,
    max: 330,
    decimals: 0,
    availability: "core",
    rateHz: 20,
    description: "Road speed as displayed by the factory cluster (includes the legal display offset)."
  }),
  S({
    id: "vehicle.speed.gps",
    name: "GPS speed",
    group: "Vehicle",
    kind: "number",
    unit: "kmh",
    min: 0,
    max: 330,
    decimals: 0,
    availability: "experimental",
    rateHz: 1,
    description: "Speed from the navigation receiver; may lag."
  }),
  S({
    id: "vehicle.odometer",
    name: "Odometer",
    group: "Vehicle",
    kind: "number",
    unit: "km",
    min: 0,
    max: 2e6,
    decimals: 0,
    availability: "core",
    rateHz: 0,
    description: "Total distance. Read-only; never written by idv7lol."
  }),
  S({
    id: "vehicle.trip.distance",
    name: "Trip distance",
    group: "Vehicle",
    kind: "number",
    unit: "km",
    min: 0,
    max: 99999,
    decimals: 1,
    availability: "common",
    rateHz: 1,
    description: "Current trip distance."
  }),
  S({
    id: "vehicle.range",
    name: "Remaining range",
    group: "Fuel",
    kind: "number",
    unit: "km",
    min: 0,
    max: 2e3,
    decimals: 0,
    availability: "core",
    rateHz: 1,
    description: "Estimated remaining range on the current energy."
  }),
  S({
    id: "vehicle.cruise.speed",
    name: "Cruise set speed",
    group: "Driver",
    kind: "number",
    unit: "kmh",
    min: 0,
    max: 250,
    decimals: 0,
    availability: "common",
    rateHz: 2,
    description: "Set speed of the cruise control / ACC, 0 when inactive."
  }),
  S({
    id: "vehicle.cruise.active",
    name: "Cruise active",
    group: "Driver",
    kind: "boolean",
    unit: "none",
    min: 0,
    max: 1,
    decimals: 0,
    availability: "common",
    rateHz: 2,
    description: "Cruise control or ACC is regulating."
  }),
  S({
    id: "vehicle.speed.limit",
    name: "Speed limit",
    group: "Environment",
    kind: "number",
    unit: "kmh",
    min: 0,
    max: 200,
    decimals: 0,
    availability: "model-dependent",
    rateHz: 1,
    description: "Speed limit recognised by the camera / map, 0 when unknown."
  }),
  // Engine
  S({
    id: "engine.rpm",
    name: "Engine speed",
    group: "Engine",
    kind: "number",
    unit: "rpm",
    min: 0,
    max: 9e3,
    decimals: 0,
    availability: "core",
    rateHz: 20,
    description: "Crankshaft speed."
  }),
  S({
    id: "engine.rpm.redline",
    name: "Redline",
    group: "Engine",
    kind: "number",
    unit: "rpm",
    min: 0,
    max: 9e3,
    decimals: 0,
    availability: "common",
    rateHz: 0,
    description: "Current maximum engine speed (lower while the engine is cold)."
  }),
  S({
    id: "engine.running",
    name: "Engine running",
    group: "Engine",
    kind: "boolean",
    unit: "none",
    min: 0,
    max: 1,
    decimals: 0,
    availability: "core",
    rateHz: 2,
    description: "The combustion engine is running."
  }),
  S({
    id: "engine.throttle",
    name: "Accelerator position",
    group: "Driver",
    kind: "number",
    unit: "percent",
    min: 0,
    max: 100,
    decimals: 0,
    availability: "core",
    rateHz: 20,
    description: "Accelerator pedal position."
  }),
  S({
    id: "engine.load",
    name: "Engine load",
    group: "Engine",
    kind: "number",
    unit: "percent",
    min: 0,
    max: 100,
    decimals: 0,
    availability: "common",
    rateHz: 10,
    description: "Calculated engine load."
  }),
  S({
    id: "engine.torque",
    name: "Engine torque",
    group: "Engine",
    kind: "number",
    unit: "nm",
    min: -200,
    max: 1e3,
    decimals: 0,
    availability: "common",
    rateHz: 10,
    description: "Actual engine torque."
  }),
  S({
    id: "engine.power",
    name: "Engine power",
    group: "Engine",
    kind: "number",
    unit: "kw",
    min: 0,
    max: 600,
    decimals: 0,
    availability: "common",
    rateHz: 10,
    description: "Actual engine power."
  }),
  S({
    id: "engine.boost",
    name: "Boost pressure",
    group: "Pressures",
    kind: "number",
    unit: "bar",
    min: -1,
    max: 3,
    decimals: 2,
    availability: "model-dependent",
    rateHz: 20,
    description: "Charge pressure relative to atmosphere; negative under vacuum. Turbocharged engines only."
  }),
  S({
    id: "engine.intake.temp",
    name: "Intake air temperature",
    group: "Temperatures",
    kind: "number",
    unit: "celsius",
    min: -40,
    max: 120,
    decimals: 0,
    availability: "common",
    rateHz: 2,
    description: "Air temperature after the intercooler."
  }),
  S({
    id: "engine.oil.temp",
    name: "Oil temperature",
    group: "Temperatures",
    kind: "number",
    unit: "celsius",
    min: -40,
    max: 160,
    decimals: 0,
    availability: "core",
    rateHz: 1,
    description: "Engine oil temperature."
  }),
  S({
    id: "engine.oil.pressure",
    name: "Oil pressure",
    group: "Pressures",
    kind: "number",
    unit: "bar",
    min: 0,
    max: 10,
    decimals: 1,
    availability: "model-dependent",
    rateHz: 5,
    description: "Engine oil pressure."
  }),
  S({
    id: "engine.coolant.temp",
    name: "Coolant temperature",
    group: "Temperatures",
    kind: "number",
    unit: "celsius",
    min: -40,
    max: 140,
    decimals: 0,
    availability: "core",
    rateHz: 1,
    description: "Engine coolant temperature."
  }),
  S({
    id: "engine.fuel.pressure",
    name: "Fuel rail pressure",
    group: "Pressures",
    kind: "number",
    unit: "bar",
    min: 0,
    max: 400,
    decimals: 0,
    availability: "model-dependent",
    rateHz: 5,
    description: "High-pressure fuel rail."
  }),
  // Transmission
  S({
    id: "transmission.gear",
    name: "Gear",
    group: "Transmission",
    kind: "enum",
    unit: "none",
    min: 0,
    max: 10,
    decimals: 0,
    enumValues: ["P", "R", "N", "D", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10"],
    availability: "core",
    rateHz: 5,
    description: "Selected / engaged gear as the factory cluster shows it."
  }),
  S({
    id: "transmission.mode",
    name: "Transmission mode",
    group: "Transmission",
    kind: "enum",
    unit: "none",
    min: 0,
    max: 3,
    decimals: 0,
    enumValues: ["D", "S", "M"],
    availability: "core",
    rateHz: 2,
    description: "Drive, Sport or Manual shifting."
  }),
  S({
    id: "transmission.oil.temp",
    name: "Transmission oil temperature",
    group: "Temperatures",
    kind: "number",
    unit: "celsius",
    min: -40,
    max: 160,
    decimals: 0,
    availability: "model-dependent",
    rateHz: 1,
    description: "Gearbox oil temperature."
  }),
  S({
    id: "transmission.shift.up",
    name: "Upshift request",
    group: "Transmission",
    kind: "boolean",
    unit: "none",
    min: 0,
    max: 1,
    decimals: 0,
    availability: "common",
    rateHz: 5,
    description: "The factory shift indicator asks for an upshift."
  }),
  // Fuel
  S({
    id: "fuel.level",
    name: "Fuel level",
    group: "Fuel",
    kind: "number",
    unit: "percent",
    min: 0,
    max: 100,
    decimals: 0,
    availability: "core",
    rateHz: 1,
    description: "Tank level in percent."
  }),
  S({
    id: "fuel.volume",
    name: "Fuel volume",
    group: "Fuel",
    kind: "number",
    unit: "liter",
    min: 0,
    max: 120,
    decimals: 1,
    availability: "common",
    rateHz: 1,
    description: "Fuel in the tank."
  }),
  S({
    id: "fuel.consumption.instant",
    name: "Instant consumption",
    group: "Fuel",
    kind: "number",
    unit: "l_100km",
    min: 0,
    max: 60,
    decimals: 1,
    availability: "common",
    rateHz: 2,
    description: "Instantaneous fuel consumption."
  }),
  S({
    id: "fuel.consumption.average",
    name: "Average consumption",
    group: "Fuel",
    kind: "number",
    unit: "l_100km",
    min: 0,
    max: 60,
    decimals: 1,
    availability: "common",
    rateHz: 1,
    description: "Average consumption of the current trip."
  }),
  S({
    id: "fuel.low",
    name: "Low fuel",
    group: "Fuel",
    kind: "boolean",
    unit: "none",
    min: 0,
    max: 1,
    decimals: 0,
    availability: "core",
    rateHz: 1,
    description: "Reserve warning active."
  }),
  // Electrical
  S({
    id: "electrical.battery.voltage",
    name: "Battery voltage",
    group: "Electrical",
    kind: "number",
    unit: "volt",
    min: 0,
    max: 18,
    decimals: 1,
    availability: "core",
    rateHz: 1,
    description: "12 V on-board battery voltage."
  }),
  S({
    id: "electrical.battery.current",
    name: "Battery current",
    group: "Electrical",
    kind: "number",
    unit: "ampere",
    min: -300,
    max: 300,
    decimals: 0,
    availability: "common",
    rateHz: 1,
    description: "12 V battery current, positive when charging."
  }),
  // Hybrid / electric
  S({
    id: "hybrid.battery.soc",
    name: "High-voltage battery charge",
    group: "Hybrid",
    kind: "number",
    unit: "percent",
    min: 0,
    max: 100,
    decimals: 0,
    availability: "model-dependent",
    rateHz: 1,
    description: "State of charge of the traction battery (PHEV/BEV)."
  }),
  S({
    id: "hybrid.battery.power",
    name: "High-voltage battery power",
    group: "Hybrid",
    kind: "number",
    unit: "kw",
    min: -200,
    max: 400,
    decimals: 1,
    availability: "model-dependent",
    rateHz: 10,
    description: "Power flow of the traction battery; negative while recuperating."
  }),
  S({
    id: "hybrid.battery.temp",
    name: "High-voltage battery temperature",
    group: "Hybrid",
    kind: "number",
    unit: "celsius",
    min: -40,
    max: 80,
    decimals: 0,
    availability: "model-dependent",
    rateHz: 1,
    description: "Traction battery temperature."
  }),
  S({
    id: "hybrid.electric.range",
    name: "Electric range",
    group: "Hybrid",
    kind: "number",
    unit: "km",
    min: 0,
    max: 800,
    decimals: 0,
    availability: "model-dependent",
    rateHz: 1,
    description: "Range on electric power only."
  }),
  S({
    id: "hybrid.mode",
    name: "Hybrid mode",
    group: "Hybrid",
    kind: "enum",
    unit: "none",
    min: 0,
    max: 3,
    decimals: 0,
    enumValues: ["HYBRID", "ELECTRIC", "SPORT", "BATTERY_CONTROL"],
    availability: "model-dependent",
    rateHz: 1,
    description: "eDrive operating mode."
  }),
  // Driver / chassis
  S({
    id: "drive.mode",
    name: "Driving mode",
    group: "Driver",
    kind: "enum",
    unit: "none",
    min: 0,
    max: 5,
    decimals: 0,
    enumValues: ["ECO_PRO", "COMFORT", "SPORT", "SPORT_PLUS", "ADAPTIVE", "TRACK"],
    availability: "core",
    rateHz: 1,
    description: "Driving Experience Control mode."
  }),
  S({
    id: "chassis.brake",
    name: "Brake pedal",
    group: "Driver",
    kind: "number",
    unit: "percent",
    min: 0,
    max: 100,
    decimals: 0,
    availability: "common",
    rateHz: 20,
    description: "Brake pressure / pedal position."
  }),
  S({
    id: "chassis.steering.angle",
    name: "Steering angle",
    group: "Chassis",
    kind: "number",
    unit: "deg",
    min: -720,
    max: 720,
    decimals: 0,
    availability: "common",
    rateHz: 20,
    description: "Steering wheel angle, positive to the left."
  }),
  S({
    id: "chassis.accel.lon",
    name: "Longitudinal acceleration",
    group: "Chassis",
    kind: "number",
    unit: "g",
    min: -2,
    max: 2,
    decimals: 2,
    availability: "common",
    rateHz: 20,
    description: "Acceleration along the car, positive forward."
  }),
  S({
    id: "chassis.accel.lat",
    name: "Lateral acceleration",
    group: "Chassis",
    kind: "number",
    unit: "g",
    min: -2,
    max: 2,
    decimals: 2,
    availability: "common",
    rateHz: 20,
    description: "Acceleration across the car, positive to the right."
  }),
  S({
    id: "chassis.yaw.rate",
    name: "Yaw rate",
    group: "Chassis",
    kind: "number",
    unit: "deg",
    min: -200,
    max: 200,
    decimals: 0,
    availability: "experimental",
    rateHz: 20,
    description: "Rotation rate around the vertical axis, deg/s."
  }),
  S({
    id: "chassis.handbrake",
    name: "Parking brake",
    group: "Chassis",
    kind: "boolean",
    unit: "none",
    min: 0,
    max: 1,
    decimals: 0,
    availability: "core",
    rateHz: 1,
    description: "Parking brake engaged."
  }),
  S({
    id: "chassis.dsc.mode",
    name: "DSC mode",
    group: "Chassis",
    kind: "enum",
    unit: "none",
    min: 0,
    max: 3,
    decimals: 0,
    enumValues: ["ON", "OFF", "DTC", "MDM"],
    availability: "common",
    rateHz: 1,
    description: "Stability control: ON, OFF (DSC off), DTC (traction mode) or MDM (M Dynamic Mode), as the DSC button set it."
  }),
  S({
    id: "chassis.tyre.pressure.fl",
    name: "Tyre pressure front left",
    group: "Chassis",
    kind: "number",
    unit: "bar",
    min: 0,
    max: 5,
    decimals: 1,
    availability: "model-dependent",
    rateHz: 0,
    description: "Tyre pressure, front left."
  }),
  S({
    id: "chassis.tyre.pressure.fr",
    name: "Tyre pressure front right",
    group: "Chassis",
    kind: "number",
    unit: "bar",
    min: 0,
    max: 5,
    decimals: 1,
    availability: "model-dependent",
    rateHz: 0,
    description: "Tyre pressure, front right."
  }),
  S({
    id: "chassis.tyre.pressure.rl",
    name: "Tyre pressure rear left",
    group: "Chassis",
    kind: "number",
    unit: "bar",
    min: 0,
    max: 5,
    decimals: 1,
    availability: "model-dependent",
    rateHz: 0,
    description: "Tyre pressure, rear left."
  }),
  S({
    id: "chassis.tyre.pressure.rr",
    name: "Tyre pressure rear right",
    group: "Chassis",
    kind: "number",
    unit: "bar",
    min: 0,
    max: 5,
    decimals: 1,
    availability: "model-dependent",
    rateHz: 0,
    description: "Tyre pressure, rear right."
  }),
  // Lighting (informational only; the factory telltales stay in charge)
  S({
    id: "light.turn.left",
    name: "Turn signal left",
    group: "Lighting",
    kind: "boolean",
    unit: "none",
    min: 0,
    max: 1,
    decimals: 0,
    availability: "core",
    rateHz: 5,
    description: "Left indicator lamp currently lit (flashes)."
  }),
  S({
    id: "light.turn.right",
    name: "Turn signal right",
    group: "Lighting",
    kind: "boolean",
    unit: "none",
    min: 0,
    max: 1,
    decimals: 0,
    availability: "core",
    rateHz: 5,
    description: "Right indicator lamp currently lit (flashes)."
  }),
  S({
    id: "light.high.beam",
    name: "High beam",
    group: "Lighting",
    kind: "boolean",
    unit: "none",
    min: 0,
    max: 1,
    decimals: 0,
    availability: "common",
    rateHz: 1,
    description: "High beam on."
  }),
  S({
    id: "light.low.beam",
    name: "Low beam",
    group: "Lighting",
    kind: "boolean",
    unit: "none",
    min: 0,
    max: 1,
    decimals: 0,
    availability: "common",
    rateHz: 1,
    description: "Low beam on."
  }),
  S({
    id: "light.fog.rear",
    name: "Rear fog light",
    group: "Lighting",
    kind: "boolean",
    unit: "none",
    min: 0,
    max: 1,
    decimals: 0,
    availability: "common",
    rateHz: 1,
    description: "Rear fog light on."
  }),
  // Environment
  S({
    id: "environment.outside.temp",
    name: "Outside temperature",
    group: "Environment",
    kind: "number",
    unit: "celsius",
    min: -50,
    max: 70,
    decimals: 1,
    availability: "core",
    rateHz: 0.2,
    description: "Ambient temperature."
  }),
  S({
    id: "environment.night",
    name: "Night mode",
    group: "Environment",
    kind: "boolean",
    unit: "none",
    min: 0,
    max: 1,
    decimals: 0,
    availability: "core",
    rateHz: 0.2,
    description: "The cluster is in night illumination."
  }),
  S({
    id: "environment.brightness",
    name: "Display brightness",
    group: "Environment",
    kind: "number",
    unit: "percent",
    min: 0,
    max: 100,
    decimals: 0,
    availability: "common",
    rateHz: 1,
    description: "Cluster backlight level."
  }),
  // Time
  S({
    id: "time.hours",
    name: "Hour",
    group: "Time",
    kind: "number",
    unit: "none",
    min: 0,
    max: 23,
    decimals: 0,
    availability: "core",
    rateHz: 1,
    description: "Local time, hours."
  }),
  S({
    id: "time.minutes",
    name: "Minute",
    group: "Time",
    kind: "number",
    unit: "none",
    min: 0,
    max: 59,
    decimals: 0,
    availability: "core",
    rateHz: 1,
    description: "Local time, minutes."
  }),
  S({
    id: "time.seconds",
    name: "Second",
    group: "Time",
    kind: "number",
    unit: "none",
    min: 0,
    max: 59,
    decimals: 0,
    availability: "core",
    rateHz: 1,
    description: "Local time, seconds."
  }),
  // System (provided by idv7lol itself)
  S({
    id: "system.signal.health",
    name: "Signal health",
    group: "System",
    kind: "number",
    unit: "percent",
    min: 0,
    max: 100,
    decimals: 0,
    availability: "core",
    rateHz: 1,
    description: "Share of bound signals currently delivering fresh data."
  }),
  S({
    id: "system.renderer.connected",
    name: "Renderer connected",
    group: "System",
    kind: "boolean",
    unit: "none",
    min: 0,
    max: 1,
    decimals: 0,
    availability: "core",
    rateHz: 1,
    description: "The cluster renderer accepted our layer."
  })
];
var BY_ID = new Map(SIGNALS.map((s) => [s.id, s]));
function getSignal(id) {
  return BY_ID.get(id);
}
var SIGNAL_IDS = SIGNALS.map((s) => s.id);

// .cache/idv7lol/packages/vehicle-signals/src/profiles.ts
var HYBRID_SIGNALS = SIGNALS.filter((s) => s.group === "Hybrid").map((s) => s.id);
var TURBO_SIGNALS = ["engine.boost"];
var COMBUSTION_SIGNALS = SIGNALS.filter(
  (s) => s.group === "Engine" || s.group === "Fuel" || s.id.startsWith("engine.")
).map((s) => s.id);
var PROFILES = [
  {
    id: "generic-ice",
    name: "Combustion engine (generic)",
    description: "Petrol or diesel car without turbo-specific or hybrid signals. The safest default.",
    excluded: [...HYBRID_SIGNALS, ...TURBO_SIGNALS]
  },
  {
    id: "turbo-ice",
    name: "Turbocharged combustion engine",
    description: "Petrol or diesel car with charge pressure available.",
    excluded: [...HYBRID_SIGNALS]
  },
  {
    id: "turbo-ice-sport",
    name: "Turbocharged, high-revving (M / M Performance)",
    description: "Turbo engine with a 7500+ rpm redline and sport transmission modes.",
    excluded: [...HYBRID_SIGNALS],
    overrides: { "engine.rpm": { max: 8e3 }, "engine.rpm.redline": { max: 8e3 } }
  },
  {
    id: "phev",
    name: "Plug-in hybrid",
    description: "Combustion engine plus a traction battery (xDrive45e, 330e, 530e\u2026).",
    excluded: []
  },
  {
    id: "bev",
    name: "Battery electric",
    description: "Electric drivetrain only (iX3, i4\u2026): no engine speed, fuel or oil signals.",
    excluded: [...COMBUSTION_SIGNALS, "transmission.oil.temp", "transmission.shift.up"]
  }
];
function getProfile(id) {
  return PROFILES.find((p) => p.id === id);
}
function profileHasSignal(profile, signalId) {
  return !profile.excluded.includes(signalId) && SIGNALS.some((s) => s.id === signalId);
}

// .cache/idv7lol/packages/theme-schema/src/bindings.ts
var UNIT_IDS = Object.keys(UNITS);
var UnitIdSchema = external_exports.enum(UNIT_IDS);
var SignalIdSchema = external_exports.string().regex(/^[a-z][a-z0-9]*(\.[a-z0-9]+)+$/, 'signal ids look like "engine.rpm"');
var PredictSchema = external_exports.object({
  enabled: external_exports.boolean().default(true),
  maxLeadMs: external_exports.number().int().min(0).max(2e3).default(400),
  maxRate: external_exports.number().positive().optional()
});
var BindingSchema = external_exports.object({
  signal: SignalIdSchema,
  min: external_exports.number().optional(),
  max: external_exports.number().optional(),
  /** Display unit; must share the signal's dimension. */
  unit: UnitIdSchema.optional(),
  scale: external_exports.number().default(1),
  offset: external_exports.number().default(0),
  clamp: external_exports.boolean().default(true),
  /**
   * Smoothing time constant in seconds (0 = none). Values are eased towards
   * the target so needles glide instead of jumping.
   */
  smoothing: external_exports.number().min(0).max(5).default(0),
  /**
   * After this many milliseconds without a fresh sample the value is stale.
   * Defaults to a multiple of the signal's catalog rate.
   */
  staleAfterMs: external_exports.number().int().positive().optional(),
  /** What a component shows while the signal is stale or unavailable. */
  fallback: external_exports.enum(["dash", "hide", "last", "zero"]).default("dash"),
  /** Extrapolate between slow samples (see PredictSchema). Absent = off. */
  predict: PredictSchema.optional()
});
var ConditionOpSchema = external_exports.enum([
  "eq",
  "neq",
  "gt",
  "gte",
  "lt",
  "lte",
  "between",
  "truthy",
  "falsy",
  "stale"
]);
var ScalarSchema = external_exports.union([external_exports.number(), external_exports.string(), external_exports.boolean()]);
var ComparisonSchema = external_exports.object({
  signal: SignalIdSchema,
  op: ConditionOpSchema,
  value: ScalarSchema.optional(),
  /** Upper bound for "between". */
  value2: external_exports.number().optional()
});
var ConditionSchema = external_exports.lazy(
  () => external_exports.union([
    ComparisonSchema,
    external_exports.object({ all: external_exports.array(ConditionSchema).min(1) }),
    external_exports.object({ any: external_exports.array(ConditionSchema).min(1) }),
    external_exports.object({ not: ConditionSchema })
  ])
);
var ZoneSchema = external_exports.object({
  from: external_exports.number(),
  to: external_exports.number(),
  color: external_exports.string(),
  label: external_exports.string().max(24).optional()
});

// .cache/idv7lol/packages/theme-schema/src/animation.ts
var AnimatablePropertySchema = external_exports.string().regex(
  /^(x|y|width|height|rotation|opacity|scale|props(\.[a-zA-Z][a-zA-Z0-9]*)+)$/,
  "animatable properties are x, y, width, height, rotation, opacity, scale or props.<path>"
);
var KeyframeSchema = external_exports.object({
  /** Normalised time within the clip, 0..1. */
  t: external_exports.number().min(0).max(1),
  value: external_exports.union([external_exports.number(), ColorSchema]),
  /** Easing from this keyframe to the next; overrides the clip default. */
  easing: EasingSchema.optional()
});
var TrackSchema = external_exports.object({
  property: AnimatablePropertySchema,
  keyframes: external_exports.array(KeyframeSchema).min(1)
});
var AnimationClipSchema = external_exports.object({
  name: external_exports.string().max(48).optional(),
  /** Duration in milliseconds. */
  duration: external_exports.number().int().positive().max(6e4),
  easing: EasingSchema.default("ease-in-out"),
  /** `true` loops forever, a number loops that many times, `false` plays once. */
  loop: external_exports.union([external_exports.boolean(), external_exports.number().int().positive()]).default(false),
  direction: external_exports.enum(["normal", "reverse", "alternate"]).default("normal"),
  tracks: external_exports.array(TrackSchema).min(1)
});
var AnimationTriggerSchema = external_exports.discriminatedUnion("on", [
  external_exports.object({ on: external_exports.literal("load") }),
  external_exports.object({ on: external_exports.literal("always") }),
  external_exports.object({ on: external_exports.literal("while"), condition: ConditionSchema }),
  external_exports.object({ on: external_exports.literal("rising"), condition: ConditionSchema }),
  external_exports.object({ on: external_exports.literal("falling"), condition: ConditionSchema }),
  external_exports.object({ on: external_exports.literal("change"), signal: SignalIdSchema })
]);
var AnimationRefSchema = external_exports.object({
  clip: IdSchema,
  trigger: AnimationTriggerSchema.default({ on: "load" }),
  /** Delay before the clip starts, milliseconds. */
  delay: external_exports.number().int().min(0).default(0)
});

// .cache/idv7lol/packages/theme-schema/src/components.ts
var BaseComponentSchema = external_exports.object({
  id: IdSchema,
  /** Display name in the Studio layers panel. */
  name: external_exports.string().max(64).optional(),
  x: external_exports.number(),
  y: external_exports.number(),
  width: external_exports.number().positive(),
  height: external_exports.number().positive(),
  rotation: external_exports.number().default(0),
  opacity: external_exports.number().min(0).max(1).default(1),
  visible: external_exports.boolean().default(true),
  /** Studio-only: prevents accidental edits. Ignored by the runtime. */
  locked: external_exports.boolean().default(false),
  anchor: AnchorSchema.default("top-left"),
  binding: BindingSchema.optional(),
  /** The component is drawn only while this holds. */
  visibleWhen: ConditionSchema.optional(),
  animations: external_exports.array(AnimationRefSchema).default([]),
  /** Free-form notes for theme authors. */
  notes: external_exports.string().max(500).optional()
});
var RectPropsSchema = external_exports.object({
  fill: FillSchema.optional(),
  stroke: StrokeSchema.optional(),
  radius: external_exports.number().min(0).default(0),
  shadow: ShadowSchema.optional()
});
var EllipsePropsSchema = external_exports.object({
  fill: FillSchema.optional(),
  stroke: StrokeSchema.optional(),
  shadow: ShadowSchema.optional()
});
var LinePropsSchema = external_exports.object({
  stroke: StrokeSchema,
  /** `diagonal` runs from top-left to bottom-right, `diagonal-flip` from bottom-left to top-right. */
  direction: external_exports.enum(["horizontal", "vertical", "diagonal", "diagonal-flip"]).default("horizontal")
});
var ArcPropsSchema = external_exports.object({
  startAngle: external_exports.number().default(135),
  sweepAngle: external_exports.number().min(-360).max(360).default(270),
  stroke: StrokeSchema,
  /** Optional pie fill between the arc and the centre. */
  fill: FillSchema.optional()
});
var TextPropsSchema = external_exports.object({
  /**
   * Literal text. With a binding, "{value}" is replaced by the formatted
   * value and "{unit}" by the unit symbol; without "{value}" the value is
   * appended. Omit the text to show just the value.
   */
  text: external_exports.string().max(200).default(""),
  style: TextStyleSchema.prefault({}),
  format: NumberFormatSchema,
  /** When true the component box clips the text; otherwise it may overflow. */
  clip: external_exports.boolean().default(false),
  /** Wrap long literal text onto several lines inside the box. */
  wrap: external_exports.boolean().default(false),
  lineHeight: external_exports.number().positive().default(1.2)
});
var ImageStrokeSchema = external_exports.object({
  mode: external_exports.enum(["erase", "restore"]),
  /** Brush diameter as a fraction of the source's shorter side. */
  size: external_exports.number().positive().max(1),
  hardness: external_exports.number().min(0).max(1).default(0.7),
  points: external_exports.array(external_exports.number()).min(2)
});
var ImageEditsSchema = external_exports.object({
  rotate: external_exports.union([external_exports.literal(0), external_exports.literal(90), external_exports.literal(180), external_exports.literal(270)]).default(0),
  flipH: external_exports.boolean().default(false),
  flipV: external_exports.boolean().default(false),
  /** Normalised to the image after rotation and flip. */
  crop: external_exports.object({
    x: external_exports.number().min(0).max(1),
    y: external_exports.number().min(0).max(1),
    width: external_exports.number().positive().max(1),
    height: external_exports.number().positive().max(1)
  }).optional(),
  brightness: external_exports.number().min(-100).max(100).default(0),
  contrast: external_exports.number().min(-100).max(100).default(0),
  saturation: external_exports.number().min(-100).max(100).default(0),
  hue: external_exports.number().min(-180).max(180).default(0),
  temperature: external_exports.number().min(-100).max(100).default(0),
  sharpen: external_exports.number().min(0).max(100).default(0),
  blur: external_exports.number().min(0).max(100).default(0),
  invert: external_exports.boolean().default(false),
  grayscale: external_exports.boolean().default(false),
  /** Colourise with a colour or palette token; amount 0..100. */
  tint: external_exports.object({ color: ColorSchema, amount: external_exports.number().min(0).max(100).default(100) }).optional(),
  vignette: external_exports.number().min(0).max(100).default(0),
  /** Corner radius as a percentage of the shorter side. */
  radius: external_exports.number().min(0).max(50).default(0),
  /** Remove a background colour. */
  colorKey: external_exports.object({
    color: external_exports.string(),
    tolerance: external_exports.number().min(0).max(100).default(15),
    softness: external_exports.number().min(0).max(100).default(10)
  }).optional(),
  strokes: external_exports.array(ImageStrokeSchema).default([])
});
var ImageSpeedFromSchema = external_exports.object({
  signal: SignalIdSchema,
  from: external_exports.number().default(0),
  to: external_exports.number().default(200),
  fastSpeed: external_exports.number().min(0.1).max(4).default(4)
});
var ImagePropsSchema = external_exports.object({
  /** Id of an entry in the theme's `assets` table. */
  asset: IdSchema,
  fit: external_exports.enum(["contain", "cover", "stretch"]).default("contain"),
  edits: ImageEditsSchema.prefault({}),
  /** Playback speed of animated pictures. */
  speed: external_exports.number().min(0.1).max(4).default(1),
  /** Ties the playback speed to a signal, such as the car's speed. */
  speedFrom: ImageSpeedFromSchema.optional()
});
var TicksSchema = external_exports.object({
  /** Number of major intervals (0 disables ticks). */
  major: external_exports.number().int().min(0).max(100).default(8),
  /** Minor ticks between two major ticks. */
  minor: external_exports.number().int().min(0).max(20).default(4),
  majorLength: external_exports.number().min(0).default(14),
  minorLength: external_exports.number().min(0).default(7),
  majorWidth: external_exports.number().min(0).default(3),
  minorWidth: external_exports.number().min(0).default(1.5),
  color: ColorSchema.default("$text"),
  minorColor: ColorSchema.optional(),
  /** Distance from the outer edge of the gauge to the ticks. */
  inset: external_exports.number().default(0),
  /** Ticks inside the redline zone use this colour. */
  redlineColor: ColorSchema.optional()
});
var GaugeLabelsSchema = external_exports.object({
  show: external_exports.boolean().default(true),
  /** Label every n-th major tick. */
  every: external_exports.number().int().min(1).default(1),
  style: TextStyleSchema.prefault({ size: 22, align: "center", baseline: "middle" }),
  /** Value divisor for labels, e.g. 1000 to label rpm as 1..8. */
  divisor: external_exports.number().positive().default(1),
  format: NumberFormatSchema,
  /** Distance from the ticks towards the centre. */
  inset: external_exports.number().default(30)
});
var NeedleSchema = external_exports.object({
  show: external_exports.boolean().default(true),
  color: ColorSchema.default("$accent"),
  /** Width at the base in pixels. */
  width: external_exports.number().min(0.5).default(6),
  /** Needle length as a fraction of the gauge radius. */
  length: external_exports.number().min(0).max(1.2).default(0.9),
  /** Tail length as a fraction of the radius (behind the pivot). */
  tail: external_exports.number().min(0).max(0.5).default(0.1),
  shape: external_exports.enum(["tapered", "bar", "arrow"]).default("tapered"),
  /**
   * A picture of your own as the needle (an asset id), pointing right with the pivot at its tail
   * end: drawn from `tail` behind the pivot to `length`, its height from the picture's proportions.
   * The colour, width and shape are then not used.
   */
  image: IdSchema.optional(),
  cap: external_exports.object({
    show: external_exports.boolean().default(true),
    radius: external_exports.number().min(0).default(14),
    color: ColorSchema.default("$surface")
  }).prefault({}),
  shadow: ShadowSchema.optional()
});
var GaugeValueTextSchema = external_exports.object({
  show: external_exports.boolean().default(false),
  style: TextStyleSchema.prefault({
    size: 64,
    align: "center",
    baseline: "middle",
    weight: "bold"
  }),
  format: NumberFormatSchema,
  unit: UnitIdSchema.optional(),
  showUnit: external_exports.boolean().default(false),
  unitStyle: TextStyleSchema.prefault({ size: 22, align: "center", baseline: "middle" }),
  /** Offset from the gauge centre, in pixels. */
  offsetX: external_exports.number().default(0),
  offsetY: external_exports.number().default(0)
});
var ArcGaugePropsSchema = external_exports.object({
  startAngle: external_exports.number().default(135),
  sweepAngle: external_exports.number().min(-360).max(360).default(270),
  track: external_exports.object({
    show: external_exports.boolean().default(true),
    color: ColorSchema.default("$track"),
    width: external_exports.number().min(0).default(16),
    cap: external_exports.enum(["butt", "round"]).default("butt")
  }).prefault({}),
  fill: external_exports.object({
    show: external_exports.boolean().default(true),
    color: FillSchema.default("$accent"),
    width: external_exports.number().min(0).default(16),
    /** `solid` sweeps a bar; `segments` lights discrete blocks. */
    mode: external_exports.enum(["solid", "segments"]).default("solid"),
    segments: external_exports.number().int().min(2).max(120).default(40),
    segmentGap: external_exports.number().min(0).max(45).default(1.5),
    cap: external_exports.enum(["butt", "round"]).default("butt"),
    /** Colour overrides by value range. */
    zones: external_exports.array(ZoneSchema).default([])
  }).prefault({}),
  ticks: TicksSchema.prefault({}),
  labels: GaugeLabelsSchema.prefault({}),
  needle: NeedleSchema.prefault({ show: false }),
  redline: external_exports.object({
    show: external_exports.boolean().default(false),
    /** Value where the redline zone starts (in the binding's unit). */
    from: external_exports.number().default(6500),
    color: ColorSchema.default("$danger"),
    width: external_exports.number().min(0).default(10),
    /** Draw the redline arc outside (`outer`) or on the track (`track`). */
    placement: external_exports.enum(["outer", "track"]).default("outer")
  }).prefault({}),
  valueText: GaugeValueTextSchema.prefault({}),
  /** Glow around the lit part of the arc. */
  glow: external_exports.object({
    show: external_exports.boolean().default(false),
    color: ColorSchema.default("$accent"),
    blur: external_exports.number().min(0).default(18)
  }).prefault({})
});
var BarGaugePropsSchema = external_exports.object({
  orientation: external_exports.enum(["horizontal", "vertical"]).default("horizontal"),
  /** `forward` fills left to right (or bottom to top), `reverse` the other way. */
  direction: external_exports.enum(["forward", "reverse"]).default("forward"),
  track: external_exports.object({
    show: external_exports.boolean().default(true),
    color: ColorSchema.default("$track"),
    radius: external_exports.number().min(0).default(4),
    stroke: StrokeSchema.optional()
  }).prefault({}),
  fill: external_exports.object({
    color: FillSchema.default("$accent"),
    radius: external_exports.number().min(0).default(4),
    mode: external_exports.enum(["solid", "segments"]).default("solid"),
    segments: external_exports.number().int().min(2).max(200).default(20),
    segmentGap: external_exports.number().min(0).default(3),
    zones: external_exports.array(ZoneSchema).default([])
  }).prefault({}),
  ticks: external_exports.object({
    show: external_exports.boolean().default(false),
    count: external_exports.number().int().min(2).max(50).default(5),
    color: ColorSchema.default("$text"),
    length: external_exports.number().min(0).default(8),
    width: external_exports.number().min(0).default(2),
    /** Where ticks sit relative to the bar. */
    side: external_exports.enum(["before", "after", "both"]).default("after")
  }).prefault({}),
  labels: external_exports.object({
    show: external_exports.boolean().default(false),
    style: TextStyleSchema.prefault({ size: 18, align: "center", baseline: "middle" }),
    format: NumberFormatSchema,
    divisor: external_exports.number().positive().default(1),
    offset: external_exports.number().default(16)
  }).prefault({}),
  /** A marker drawn at a value (e.g. a cold-limit tick). */
  marker: external_exports.object({
    show: external_exports.boolean().default(false),
    value: external_exports.number().default(0),
    color: ColorSchema.default("$text"),
    width: external_exports.number().min(0).default(3)
  }).prefault({}),
  glow: external_exports.object({
    show: external_exports.boolean().default(false),
    color: ColorSchema.default("$accent"),
    blur: external_exports.number().min(0).default(14)
  }).prefault({})
});
var DigitalValuePropsSchema = external_exports.object({
  format: NumberFormatSchema,
  unit: UnitIdSchema.optional(),
  showUnit: external_exports.boolean().default(true),
  label: external_exports.string().max(40).default(""),
  layout: external_exports.enum(["stacked", "inline", "label-left"]).default("stacked"),
  valueStyle: TextStyleSchema.prefault({
    size: 96,
    weight: "bold",
    align: "center",
    baseline: "middle"
  }),
  unitStyle: TextStyleSchema.prefault({
    size: 24,
    align: "center",
    baseline: "middle",
    color: "$text-muted"
  }),
  labelStyle: TextStyleSchema.prefault({
    size: 20,
    align: "center",
    baseline: "middle",
    color: "$text-muted",
    uppercase: true
  }),
  /** Colour overrides by value range (replaces the value colour). */
  zones: external_exports.array(ZoneSchema).default([]),
  background: FillSchema.optional(),
  stroke: StrokeSchema.optional(),
  radius: external_exports.number().min(0).default(0),
  padding: external_exports.number().min(0).default(0),
  /** Keep the width constant with tabular digits (recommended for speed). */
  tabular: external_exports.boolean().default(true)
});
var GearIndicatorPropsSchema = external_exports.object({
  style: TextStyleSchema.prefault({
    size: 120,
    weight: "bold",
    align: "center",
    baseline: "middle"
  }),
  /** Show D/S/M next to the gear (bound to transmission.mode). */
  showMode: external_exports.boolean().default(true),
  modeStyle: TextStyleSchema.prefault({
    size: 36,
    align: "center",
    baseline: "middle",
    color: "$text-muted"
  }),
  modeSignal: external_exports.string().default("transmission.mode"),
  /** Colour used while the transmission is in manual mode. */
  manualColor: ColorSchema.optional(),
  /** Remap gear values to display strings, e.g. {"N": "N", "P": "P"}. */
  mapping: external_exports.record(external_exports.string(), external_exports.string()).prefault({}),
  background: FillSchema.optional(),
  radius: external_exports.number().min(0).default(0)
});
var ShiftLightsPropsSchema = external_exports.object({
  count: external_exports.number().int().min(1).max(32).default(10),
  shape: external_exports.enum(["circle", "rect", "pill"]).default("circle"),
  gap: external_exports.number().min(0).default(8),
  /** Value where the first light turns on and where all are on (binding unit). */
  from: external_exports.number().default(5e3),
  to: external_exports.number().default(7e3),
  /** Above this value all lights flash. 0 disables. */
  flashAbove: external_exports.number().default(0),
  flashRateHz: external_exports.number().min(0.5).max(20).default(6),
  /** Colour per light; shorter arrays repeat the last colour. */
  colors: external_exports.array(ColorSchema).min(1).default([
    "$success",
    "$success",
    "$success",
    "$warning",
    "$warning",
    "$warning",
    "$danger",
    "$danger",
    "$danger",
    "$accent"
  ]),
  offColor: ColorSchema.default("$track"),
  /** Light from the outside in (both ends towards the centre). */
  symmetric: external_exports.boolean().default(false),
  glow: external_exports.boolean().default(true)
});
var ClockPropsSchema = external_exports.object({
  format: external_exports.enum(["24h", "12h"]).default("24h"),
  showSeconds: external_exports.boolean().default(false),
  showSuffix: external_exports.boolean().default(true),
  style: TextStyleSchema.prefault({ size: 36, align: "center", baseline: "middle" }),
  /** Blink the colon every second. */
  blinkColon: external_exports.boolean().default(false)
});
var TelltaleIconSchema = external_exports.enum([
  "turn-left",
  "turn-right",
  "high-beam",
  "low-beam",
  "fog-rear",
  "parking-brake",
  "cruise",
  "battery",
  "fuel",
  "engine",
  "oil",
  "coolant",
  "snowflake",
  "custom"
]);
var TelltalePropsSchema = external_exports.object({
  icon: TelltaleIconSchema.default("turn-left"),
  /** Asset id for `custom` icons. */
  asset: IdSchema.optional(),
  onColor: ColorSchema.default("$success"),
  offColor: ColorSchema.default("$track"),
  hideWhenOff: external_exports.boolean().default(false)
});
var AlertPropsSchema = external_exports.object({
  text: external_exports.string().max(80).default("Warning"),
  /** 1 (lowest) to 9 (highest). */
  priority: external_exports.number().int().min(1).max(9).default(5),
  /** A built-in icon, a `custom` one (`asset`), or none. */
  icon: external_exports.union([TelltaleIconSchema, external_exports.literal("none")]).default("none"),
  asset: IdSchema.optional(),
  iconColor: ColorSchema.default("$danger"),
  style: TextStyleSchema.prefault({
    size: 26,
    weight: "bold",
    align: "center",
    baseline: "middle"
  }),
  fill: FillSchema.default("$surface"),
  stroke: StrokeSchema.prefault({ color: "$danger", width: 3 }),
  radius: external_exports.number().min(0).default(16),
  /** Blink twice a second while shown. */
  flash: external_exports.boolean().default(false)
});
var StatusRowSchema = external_exports.object({
  label: external_exports.string().max(40),
  binding: BindingSchema,
  format: NumberFormatSchema,
  unit: UnitIdSchema.optional(),
  showUnit: external_exports.boolean().default(true)
});
var StatusPanelPropsSchema = external_exports.object({
  rows: external_exports.array(StatusRowSchema).min(1).max(12),
  rowHeight: external_exports.number().positive().default(44),
  labelStyle: TextStyleSchema.prefault({
    size: 20,
    align: "left",
    baseline: "middle",
    color: "$text-muted"
  }),
  valueStyle: TextStyleSchema.prefault({
    size: 26,
    align: "right",
    baseline: "middle",
    weight: "medium"
  }),
  unitStyle: TextStyleSchema.prefault({
    size: 18,
    align: "left",
    baseline: "middle",
    color: "$text-muted"
  }),
  background: FillSchema.optional(),
  radius: external_exports.number().min(0).default(12),
  padding: external_exports.number().min(0).default(16),
  divider: StrokeSchema.optional()
});
var MAP_MIN_SIZE = { width: 64, height: 32 };
var MapPropsSchema = external_exports.object({
  /** What the window shows while no map is there: in the Studio, and in the car with the map off. */
  fill: ColorSchema.default("#11161c"),
  radius: external_exports.number().min(0).default(0),
  stroke: StrokeSchema.optional(),
  /**
   * What of the map the window shows. `cover`: its middle, as large as fills the window, in the
   * window's proportions. `contain`: all of it, as large as fits, the fill around it.
   */
  fit: external_exports.enum(["cover", "contain"]).default("cover")
});
var C = (type, props) => BaseComponentSchema.extend({ type: external_exports.literal(type), props });
var RectComponentSchema = C("rect", RectPropsSchema.prefault({}));
var EllipseComponentSchema = C("ellipse", EllipsePropsSchema.prefault({}));
var LineComponentSchema = C("line", LinePropsSchema);
var ArcComponentSchema = C("arc", ArcPropsSchema);
var TextComponentSchema = C("text", TextPropsSchema.prefault({}));
var ImageComponentSchema = C("image", ImagePropsSchema);
var ArcGaugeComponentSchema = C("gauge.arc", ArcGaugePropsSchema.prefault({}));
var BarGaugeComponentSchema = C("gauge.bar", BarGaugePropsSchema.prefault({}));
var DigitalValueComponentSchema = C("value.digital", DigitalValuePropsSchema.prefault({}));
var GearIndicatorComponentSchema = C(
  "indicator.gear",
  GearIndicatorPropsSchema.prefault({})
);
var ShiftLightsComponentSchema = C(
  "indicator.shiftlights",
  ShiftLightsPropsSchema.prefault({})
);
var ClockComponentSchema = C("clock", ClockPropsSchema.prefault({}));
var TelltaleComponentSchema = C("telltale", TelltalePropsSchema.prefault({}));
var StatusPanelComponentSchema = C("status.panel", StatusPanelPropsSchema);
var AlertComponentSchema = C("alert", AlertPropsSchema.prefault({}));
var MapComponentSchema = C("map", MapPropsSchema.prefault({}));
var GroupComponentSchema = BaseComponentSchema.extend({
  type: external_exports.literal("group"),
  props: external_exports.object({
    children: external_exports.array(external_exports.lazy(() => ComponentSchema)),
    clip: external_exports.boolean().default(false)
  })
});
var ComponentSchema = external_exports.lazy(
  () => external_exports.discriminatedUnion("type", [
    RectComponentSchema,
    EllipseComponentSchema,
    LineComponentSchema,
    ArcComponentSchema,
    TextComponentSchema,
    ImageComponentSchema,
    ArcGaugeComponentSchema,
    BarGaugeComponentSchema,
    DigitalValueComponentSchema,
    GearIndicatorComponentSchema,
    ShiftLightsComponentSchema,
    ClockComponentSchema,
    TelltaleComponentSchema,
    StatusPanelComponentSchema,
    AlertComponentSchema,
    MapComponentSchema,
    GroupComponentSchema
  ])
);

// .cache/idv7lol/packages/theme-schema/src/options.ts
var OptionValueIdSchema = external_exports.string().regex(/^[a-z0-9][a-z0-9._-]{0,63}$/, 'option values look like "red" or "engine.oil.temp"');
var OptionPatchSchema = external_exports.object({
  component: IdSchema,
  set: external_exports.record(
    external_exports.string().regex(/^[a-zA-Z][a-zA-Z0-9]*(\.[a-zA-Z0-9]+)*$/, 'paths look like "props.needle.color"').refine((p) => !FORBIDDEN_PATHS.some((f) => p === f || p.startsWith(f + ".")), {
      message: "an option cannot change a component's id, type, children or visibility"
    }),
    external_exports.unknown()
  )
});
var FORBIDDEN_PATHS = ["id", "type", "props.children", "visible"];
var OptionBindingSchema = external_exports.object({
  min: external_exports.number().optional(),
  max: external_exports.number().optional(),
  unit: UnitIdSchema.optional(),
  scale: external_exports.number().optional(),
  offset: external_exports.number().optional(),
  smoothing: external_exports.number().min(0).max(5).optional()
});
var OptionValueSchema = external_exports.object({
  id: OptionValueIdSchema,
  label: external_exports.string().min(1).max(40),
  /** Palette colours this value sets, in every palette of the theme. */
  colors: external_exports.record(external_exports.string().regex(/^[a-z][a-z0-9-]*$/), ColorLiteralSchema).prefault({}),
  set: external_exports.array(OptionPatchSchema).max(64).default([]),
  /** Slots: the signal the targets show. */
  signal: SignalIdSchema.optional(),
  binding: OptionBindingSchema.optional()
});
var ThemeOptionSchema = external_exports.object({
  id: IdSchema,
  label: external_exports.string().min(1).max(40),
  kind: external_exports.enum(["choice", "slot"]).default("choice"),
  /** Slots: the components (with a binding) that show the chosen signal. */
  targets: external_exports.array(IdSchema).max(16).default([]),
  /**
   * Slots: a value.digital target whose label is not empty takes the value's label, so the
   * panel names what it shows.
   */
  relabel: external_exports.boolean().default(true),
  /** The value the theme is drawn with; the first when absent. */
  default: OptionValueIdSchema.optional(),
  values: external_exports.array(OptionValueSchema).min(1).max(24)
}).superRefine((o, ctx) => {
  const ids = /* @__PURE__ */ new Set();
  o.values.forEach((v, i) => {
    if (ids.has(v.id))
      ctx.addIssue({
        code: "custom",
        message: `value "${v.id}" twice`,
        path: ["values", i, "id"]
      });
    ids.add(v.id);
    if (o.kind === "slot" && !v.signal)
      ctx.addIssue({
        code: "custom",
        message: "every value of a slot names a signal",
        path: ["values", i, "signal"]
      });
  });
  if (o.default !== void 0 && !ids.has(o.default))
    ctx.addIssue({
      code: "custom",
      message: `the default "${o.default}" is not one of the values`,
      path: ["default"]
    });
  if (o.kind === "slot" && !o.targets.length)
    ctx.addIssue({
      code: "custom",
      message: "a slot needs at least one target component",
      path: ["targets"]
    });
});
var MAX_THEME_OPTIONS = 8;
var ThemeOptionsSchema = external_exports.array(ThemeOptionSchema).max(MAX_THEME_OPTIONS).default([]).superRefine((list, ctx) => {
  const ids = /* @__PURE__ */ new Set();
  list.forEach((o, i) => {
    if (ids.has(o.id))
      ctx.addIssue({ code: "custom", message: `option "${o.id}" twice`, path: [i, "id"] });
    ids.add(o.id);
  });
});
function defaultValueOf(o) {
  return o.default ?? o.values[0].id;
}
function resolveChoices(options, choices = {}) {
  const out = {};
  for (const o of options) {
    const want = choices[o.id];
    out[o.id] = typeof want === "string" && o.values.some((v) => v.id === want) ? want : defaultValueOf(o);
  }
  return out;
}
function setPath(obj, path, value) {
  const [head, ...rest] = path.split(".");
  const copy = { ...obj };
  if (!rest.length) copy[head] = structuredCloneSafe(value);
  else {
    const inner = copy[head];
    copy[head] = setPath(
      inner && typeof inner === "object" && !Array.isArray(inner) ? inner : {},
      rest.join("."),
      value
    );
  }
  return copy;
}
function structuredCloneSafe(v) {
  return v === void 0 || v === null || typeof v !== "object" ? v : JSON.parse(JSON.stringify(v));
}
function optionComponents(o) {
  const ids = new Set(o.kind === "slot" ? o.targets : []);
  for (const v of o.values) for (const p of v.set) ids.add(p.component);
  return [...ids];
}
function optionTokens(o) {
  const out = /* @__PURE__ */ new Set();
  for (const v of o.values) for (const t of Object.keys(v.colors)) out.add(t);
  return [...out];
}
function applyToComponent(c, o, v) {
  let out = c;
  if (o.kind === "slot" && v.signal && o.targets.includes(c.id) && c.binding) {
    const b = c.binding;
    const changed = b.signal !== v.signal;
    const binding = { ...b, signal: v.signal };
    if (changed) {
      delete binding["min"];
      delete binding["max"];
      delete binding["unit"];
      binding["scale"] = 1;
      binding["offset"] = 0;
    }
    for (const [k, x] of Object.entries(v.binding ?? {})) if (x !== void 0) binding[k] = x;
    out = { ...out, binding };
    if (changed && c.type === "value.digital") {
      const props = { ...c.props };
      if (!v.binding?.unit) delete props["unit"];
      else props["unit"] = v.binding.unit;
      if (o.relabel && typeof props["label"] === "string" && props["label"])
        props["label"] = v.label;
      out = { ...out, props };
    }
    if (changed && c.type === "gauge.arc") {
      const props = c.props;
      const vt = props["valueText"];
      if (vt && vt["unit"] !== void 0) {
        const valueText2 = { ...vt };
        if (v.binding?.unit) valueText2["unit"] = v.binding.unit;
        else delete valueText2["unit"];
        out = { ...out, props: { ...props, valueText: valueText2 } };
      }
    }
  }
  for (const p of v.set)
    if (p.component === c.id)
      for (const [path, value] of Object.entries(p.set)) out = setPath(out, path, value);
  return out;
}
function applyThemeOptions(theme, choices = {}) {
  const options = theme.options ?? [];
  if (!options.length) return theme;
  const chosen = resolveChoices(options, choices);
  let palettes = theme.palettes;
  let components = theme.components;
  for (const o of options) {
    const v = o.values.find((x) => x.id === chosen[o.id]);
    const touched = new Set(optionComponents(o));
    if (touched.size) {
      const walk3 = (list) => list.map((c) => {
        let out = touched.has(c.id) ? applyToComponent(c, o, v) : c;
        if (out.type === "group")
          out = { ...out, props: { ...out.props, children: walk3(out.props.children) } };
        return out;
      });
      components = walk3(components);
    }
    if (Object.keys(v.colors).length)
      palettes = Object.fromEntries(
        Object.entries(palettes).map(([id, p]) => [
          id,
          { ...p, colors: { ...p.colors, ...v.colors } }
        ])
      );
  }
  return { ...theme, palettes, components };
}

// .cache/idv7lol/packages/theme-schema/src/theme.ts
var SCHEMA_VERSION = 1;
var REQUIRED_PALETTE_TOKENS = [
  "background",
  "surface",
  "text",
  "text-muted",
  "accent",
  "track",
  "success",
  "warning",
  "danger"
];
var PaletteSchema = external_exports.object({
  name: external_exports.string().max(48),
  colors: external_exports.record(external_exports.string().regex(/^[a-z][a-z0-9-]*$/), ColorLiteralSchema)
});
var DriveModeSchema = external_exports.enum([
  "ECO_PRO",
  "COMFORT",
  "SPORT",
  "SPORT_PLUS",
  "ADAPTIVE",
  "TRACK"
]);
var PaletteSelectionSchema = external_exports.object({
  default: IdSchema,
  /** Switch palettes with the Driving Experience Control mode when the car reports it. */
  byDriveMode: external_exports.partialRecord(DriveModeSchema, IdSchema).prefault({}),
  /** Let the user override the automatic choice from the idv7lol menu. */
  allowManual: external_exports.boolean().default(true)
});
var FontSchema = external_exports.object({
  /** Logical family. The compiler maps it to the fonts the renderer provides. */
  family: external_exports.enum(["sans", "sans-condensed", "mono", "display"]).default("sans"),
  /** Optional custom font file (TTF/OTF) relative to the theme folder. */
  file: external_exports.string().max(200).optional()
});
var AssetAnimationSchema = external_exports.object({
  frames: external_exports.number().int().min(2).max(255),
  columns: external_exports.number().int().positive(),
  frameWidth: external_exports.number().int().positive(),
  frameHeight: external_exports.number().int().positive(),
  /** Display time of each frame in milliseconds. */
  durations: external_exports.array(external_exports.number().positive().max(6e4))
}).refine((a) => a.durations.length === a.frames, {
  message: "an animation needs one duration per frame",
  path: ["durations"]
});
var AssetSchema = external_exports.object({
  type: external_exports.enum(["image"]),
  /** Display name, usually the imported file's name. */
  name: external_exports.string().max(120).optional(),
  /** PNG file relative to the theme folder. */
  path: external_exports.string().max(200).optional(),
  /** Embedded PNG, so a theme saved from the Studio is one self-contained file. */
  data: external_exports.string().startsWith("data:image/png;base64,", "embedded images must be PNG data URLs").optional(),
  width: external_exports.number().int().positive().optional(),
  height: external_exports.number().int().positive().optional(),
  license: external_exports.string().max(120).optional(),
  animation: AssetAnimationSchema.optional()
}).refine((a) => a.path !== void 0 || a.data !== void 0, {
  message: "an image asset needs a file path or embedded data"
});
var ReservedZoneSchema = RectSchema.extend({
  id: IdSchema,
  name: external_exports.string().max(64),
  /**
   * `factory` zones are drawn over by the factory cluster (telltales, cowl,
   * gear bracket): content there is hidden or must not be essential.
   * `keep-clear` zones must stay empty. `info` zones are informational
   * (e.g. the stock map window) and never produce validation errors.
   */
  kind: external_exports.enum(["factory", "keep-clear", "info"]).default("factory"),
  /**
   * Optional polygon (layout pixels) for non-rectangular zones such as the
   * slanted glass corners. The rect is then the polygon's bounding box.
   */
  polygon: external_exports.array(PointSchema).min(3).optional()
});
var LayoutSchema = external_exports.object({
  width: external_exports.number().int().min(320).max(4096),
  height: external_exports.number().int().min(200).max(2160),
  background: FillSchema.default("$background"),
  /**
   * Areas of the instrument cluster the factory software may draw over, or that
   * must stay clear. Defaults come from the display profile.
   */
  reservedZones: external_exports.array(ReservedZoneSchema).default([])
});
var TargetSchema = external_exports.object({
  platform: external_exports.literal("idrive7-mgu").default("idrive7-mgu"),
  /** Display profile id, e.g. "kombi-id7-12.3". */
  display: external_exports.string().default("kombi-id7-12.3"),
  renderer: external_exports.literal("cluster-render").default("cluster-render"),
  /** Minimum renderer version known to work, semver. */
  minRendererVersion: SemverSchema.optional()
});
var ThemeMetaSchema = external_exports.object({
  createdWith: external_exports.string().max(80).optional(),
  created: external_exports.string().datetime().optional(),
  modified: external_exports.string().datetime().optional(),
  tags: external_exports.array(external_exports.string().max(24)).max(10).default([]),
  /** Preview image path relative to the theme folder. */
  preview: external_exports.string().max(200).optional()
});
var ThemeSchema = external_exports.object({
  schemaVersion: external_exports.literal(SCHEMA_VERSION),
  id: IdSchema,
  name: external_exports.string().min(1).max(64),
  version: SemverSchema,
  author: external_exports.string().max(80).default(""),
  description: external_exports.string().max(500).default(""),
  license: external_exports.string().max(80).default("GPL-3.0-or-later"),
  target: TargetSchema.prefault({}),
  /** Vehicle profile id from the signal catalog. */
  vehicleProfile: external_exports.string().default("turbo-ice"),
  layout: LayoutSchema,
  palettes: external_exports.record(IdSchema, PaletteSchema),
  palette: PaletteSelectionSchema,
  fonts: external_exports.record(IdSchema, FontSchema).prefault({ default: { family: "sans" } }),
  /** Named text styles: a text that `use`s one follows it (TextStyle.use). */
  textStyles: external_exports.record(IdSchema, NamedTextStyleSchema).prefault({}),
  assets: external_exports.record(IdSchema, AssetSchema).prefault({}),
  animations: external_exports.record(IdSchema, AnimationClipSchema).prefault({}),
  components: external_exports.array(ComponentSchema),
  /** Choices the driver makes inside this theme and readout slots (options.ts). */
  options: ThemeOptionsSchema,
  meta: ThemeMetaSchema.prefault({})
});

// .cache/idv7lol/packages/theme-schema/src/display-profiles.ts
function cornerPolygons(width) {
  const run = 217 / 0.55;
  return [
    {
      id: "glass-corner-left",
      name: "Glass corner (left)",
      kind: "keep-clear",
      x: 0,
      y: 0,
      width: run,
      height: 217,
      polygon: [
        { x: 0, y: 0 },
        { x: run, y: 0 },
        { x: 0, y: 217 }
      ]
    },
    {
      id: "glass-corner-right",
      name: "Glass corner (right)",
      kind: "keep-clear",
      x: width - run,
      y: 0,
      width: run,
      height: 217,
      polygon: [
        { x: width, y: 0 },
        { x: width - run, y: 0 },
        { x: width, y: 217 }
      ]
    }
  ];
}
var DISPLAY_PROFILES = [
  {
    id: "kombi-id7-12.3",
    name: 'iDrive 7 instrument cluster 12.3" (1920\xD7720)',
    width: 1920,
    height: 720,
    diagonal: 12.3,
    renderTarget: "panel",
    verified: false,
    notes: 'cluster-render "panel" target: slot 0x203, 1920\xD7720, drawn above the factory gauges and below the factory telltales and pop-ups. The reserved zones mirror those used by Cluster Layouts on real cars. idv7lol has drawn on one car (a 2021 X4 M) but has not measured these zones there yet.',
    reservedZones: [
      {
        id: "cowl",
        name: "Top cowl (factory telltales)",
        kind: "factory",
        x: 730,
        y: 0,
        width: 460,
        height: 128
      },
      {
        id: "gear-bracket",
        name: "Gear bracket (factory gear display)",
        kind: "factory",
        x: 1410,
        y: 262,
        width: 252,
        height: 192
      },
      {
        id: "edrive-box",
        name: "eDrive status box (hybrids)",
        kind: "factory",
        x: 1770,
        y: 170,
        width: 150,
        height: 95
      },
      {
        id: "telltales-bottom",
        name: "Bottom telltale strip",
        kind: "factory",
        x: 560,
        y: 652,
        width: 960,
        height: 68
      },
      ...cornerPolygons(1920),
      {
        id: "stock-map-window",
        name: "Stock map window (slot 0x100)",
        kind: "info",
        x: 416,
        y: 120,
        width: 1088,
        height: 480
      },
      // The zones below are reported by other cluster projects from their cars and photos
      // (Cluster Layouts' STRIP_Y and M boxes, bimmer-lab issue #5, cruzen991). idv7lol hasn't
      // measured them, so they are drawn as hints and never raise findings.
      {
        id: "bottom-strip",
        name: "Bottom strip: the car's own (the car app cuts layouts here)",
        kind: "info",
        x: 0,
        y: 646,
        width: 1920,
        height: 74
      },
      {
        id: "m-box-left",
        name: "M cars: cluster box (approx. \xB110 px)",
        kind: "info",
        x: 793,
        y: 289,
        width: 246,
        height: 92
      },
      {
        id: "m-box-right",
        name: "M cars: cluster box (approx. \xB110 px)",
        kind: "info",
        x: 1223,
        y: 328,
        width: 171,
        height: 78
      },
      {
        id: "driver-camera",
        name: "Driver camera notch (cars with it, to y \u2248 147)",
        kind: "info",
        x: 740,
        y: 128,
        width: 440,
        height: 19
      }
    ]
  }
];
function getDisplayProfile(id) {
  return DISPLAY_PROFILES.find((p) => p.id === id);
}

// .cache/idv7lol/packages/theme-schema/src/factory.ts
var DEFAULT_SIZES = {
  rect: { width: 200, height: 120 },
  ellipse: { width: 160, height: 160 },
  line: { width: 300, height: 2 },
  arc: { width: 300, height: 300 },
  text: { width: 240, height: 48 },
  image: { width: 200, height: 200 },
  "gauge.arc": { width: 520, height: 520 },
  "gauge.bar": { width: 600, height: 40 },
  "value.digital": { width: 320, height: 160 },
  "indicator.gear": { width: 160, height: 160 },
  "indicator.shiftlights": { width: 700, height: 40 },
  clock: { width: 200, height: 48 },
  telltale: { width: 64, height: 64 },
  "status.panel": { width: 360, height: 220 },
  alert: { width: 420, height: 72 },
  map: { width: 540, height: 360 },
  group: { width: 400, height: 300 }
};
function requiredProps(type) {
  switch (type) {
    case "line":
      return { stroke: { color: "$text-muted", width: 2 } };
    case "arc":
      return { stroke: { color: "$track", width: 12 } };
    case "image":
      return { asset: "logo" };
    case "status.panel":
      return {
        rows: [
          { label: "Oil", binding: { signal: "engine.oil.temp" }, format: "0", unit: "celsius" },
          {
            label: "Coolant",
            binding: { signal: "engine.coolant.temp" },
            format: "0",
            unit: "celsius"
          },
          {
            label: "Battery",
            binding: { signal: "electrical.battery.voltage" },
            format: "0.0",
            unit: "volt"
          }
        ]
      };
    case "group":
      return { children: [] };
    default:
      return {};
  }
}
function defaultBinding(type) {
  switch (type) {
    case "gauge.arc":
      return { signal: "engine.rpm", smoothing: 0.08 };
    case "gauge.bar":
      return { signal: "fuel.level" };
    case "value.digital":
      return { signal: "vehicle.speed" };
    case "indicator.gear":
      return { signal: "transmission.gear" };
    case "indicator.shiftlights":
      return { signal: "engine.rpm" };
    case "telltale":
      return { signal: "light.turn.left" };
    default:
      return void 0;
  }
}
var counter = 0;
function nextComponentId(type, existing = []) {
  const taken = new Set(existing);
  const base = type.replace(/\./g, "-");
  let id = "";
  do {
    counter += 1;
    id = `${base}-${counter}`;
  } while (taken.has(id));
  return id;
}
function createComponent(type, overrides = {}) {
  const size = DEFAULT_SIZES[type];
  const binding = defaultBinding(type);
  const input2 = {
    id: overrides.id ?? nextComponentId(type),
    type,
    x: 0,
    y: 0,
    width: size.width,
    height: size.height,
    ...binding ? { binding } : {},
    ...overrides,
    props: { ...requiredProps(type), ...overrides.props ?? {} }
  };
  return ComponentSchema.parse(input2);
}

// .cache/idv7lol/packages/theme-schema/src/parse.ts
function formatPath(path) {
  let out = "";
  for (const seg of path) {
    if (typeof seg === "number") out += `[${seg}]`;
    else out += out ? `.${String(seg)}` : String(seg);
  }
  return out || "(root)";
}
function issuesFromZod(error2) {
  return error2.issues.map((i) => ({
    path: formatPath(i.path),
    message: i.message,
    code: i.code
  }));
}
function migrateTheme(doc) {
  if (doc && typeof doc === "object") {
    const v = doc.schemaVersion;
    if (v === void 0) return { ...doc, schemaVersion: SCHEMA_VERSION };
  }
  return doc;
}
function parseTheme(doc) {
  const migrated = migrateTheme(doc);
  const result = ThemeSchema.safeParse(migrated);
  if (result.success) return { ok: true, theme: result.data };
  return { ok: false, issues: issuesFromZod(result.error) };
}

// .cache/idv7lol/packages/theme-schema/src/text-styles.ts
var NAMED_STYLE_KEYS = [
  "font",
  "size",
  "weight",
  "color",
  "letterSpacing",
  "uppercase"
];
function isTextStyle(v) {
  if (!v || typeof v !== "object" || Array.isArray(v)) return false;
  const o = v;
  return typeof o["size"] === "number" && typeof o["weight"] === "string" && "color" in o && "align" in o;
}
function applyNamedStyle(style, styles) {
  const named = style.use ? styles[style.use] : void 0;
  if (!named) return style;
  let changed = false;
  const out = { ...style };
  for (const k of NAMED_STYLE_KEYS) {
    if (out[k] !== named[k]) {
      out[k] = named[k];
      changed = true;
    }
  }
  return changed ? out : style;
}
function walk(v, styles) {
  if (Array.isArray(v)) {
    let changed2 = false;
    const out2 = v.map((x) => {
      const y = walk(x, styles);
      if (y !== x) changed2 = true;
      return y;
    });
    return changed2 ? out2 : v;
  }
  if (!v || typeof v !== "object") return v;
  if (isTextStyle(v)) return applyNamedStyle(v, styles);
  let changed = false;
  const out = {};
  for (const [k, x] of Object.entries(v)) {
    const y = walk(x, styles);
    if (y !== x) changed = true;
    out[k] = y;
  }
  return changed ? out : v;
}
var cache = /* @__PURE__ */ new WeakMap();
function resolveTextStyles(theme) {
  const styles = theme.textStyles ?? {};
  if (!Object.keys(styles).length) return theme;
  const hit = cache.get(theme);
  if (hit) return hit;
  const components = walk(theme.components, styles);
  const out = components === theme.components ? theme : { ...theme, components };
  cache.set(theme, out);
  return out;
}
function unknownTextStyles(theme) {
  const styles = theme.textStyles ?? {};
  const missing = /* @__PURE__ */ new Set();
  const visit2 = (v) => {
    if (Array.isArray(v)) v.forEach(visit2);
    else if (v && typeof v === "object") {
      if (isTextStyle(v) && v.use && !styles[v.use]) missing.add(v.use);
      Object.values(v).forEach(visit2);
    }
  };
  visit2(theme.components);
  return [...missing];
}

// .cache/idv7lol/packages/theme-schema/src/unit-systems.ts
var UNIT_GROUPS = ["speed", "temperature", "pressure"];
function pairs(choice) {
  const out = {};
  if (choice.speed === "mph") {
    out["speed"] = { from: "kmh", to: "mph", group: "speed" };
    out["distance"] = { from: "km", to: "mi", group: "speed" };
  }
  if (choice.temperature === "fahrenheit")
    out["temperature"] = { from: "celsius", to: "fahrenheit", group: "temperature" };
  if (choice.pressure === "psi") out["pressure"] = { from: "bar", to: "psi", group: "pressure" };
  return out;
}
function pairOf(b, table) {
  if (!b) return void 0;
  const def = getSignal(b.signal);
  if (!def || def.kind !== "number") return void 0;
  const pair = table[UNITS[def.unit].dimension];
  if (!pair) return void 0;
  if ((b.unit ?? def.unit) !== pair.from || def.unit !== pair.from) return void 0;
  if (b.scale !== 1 || b.offset !== 0) return void 0;
  return pair;
}
var NICE = [1, 2, 2.5, 5];
function isNice(v) {
  if (!(v > 0)) return false;
  const m = v / Math.pow(10, Math.floor(Math.log10(v) + 1e-9));
  return NICE.some((n) => Math.abs(m - n) < 1e-6) || Math.abs(m - 10) < 1e-6;
}
var round6 = (v) => Math.round(v * 1e6) / 1e6;
function niceScale(min, max, intervals, every, fixedEvery = false) {
  const span = max - min;
  if (!(span > 0) || intervals < 1) return { min, max, intervals, every };
  const tol = span * 0.04;
  const labels0 = intervals / every + 1;
  let best = null;
  let bestScore = Infinity;
  const top = Math.ceil(Math.log10(span));
  for (let k = top - 3; k <= top; k++)
    for (const base of NICE) {
      const s = base * Math.pow(10, k);
      const lo = round6(s * Math.floor((min + tol) / s + 1e-9));
      const hi = round6(s * Math.ceil((max - tol) / s - 1e-9));
      const n = Math.round((hi - lo) / s);
      if (n < 1 || n > 100 || hi <= lo) continue;
      for (const e of fixedEvery ? [1] : [1, 2, 3, 4, 5, 6]) {
        if (e > n) continue;
        const labels = n / e + 1;
        if (labels > (labels0 < 10 ? Math.ceil(labels0 * 1.2) : labels0)) continue;
        const score = Math.abs(n - intervals) / intervals * 0.5 + Math.abs(labels - labels0) / labels0 + (isNice(s * e) ? 0 : 1) + (n % e ? 0.3 : 0) + Math.abs((hi - lo) / span - 1) * 0.5;
        if (score < bestScore - 1e-9) {
          bestScore = score;
          best = { min: lo, max: hi, intervals: n, every: e };
        }
      }
    }
  return best ?? { min, max, intervals, every };
}
function fewerDecimals(format) {
  return format.replace(
    /\.(0+)/,
    (_m, zeros) => zeros.length > 1 ? "." + zeros.slice(1) : ""
  );
}
function cased(word, like) {
  return like === like.toUpperCase() && like !== like.toLowerCase() ? word.toUpperCase() : word;
}
function relabel(text, pair) {
  switch (pair.from) {
    case "kmh":
      return text.replace(/km\/h/gi, (m) => cased("mph", m));
    case "km":
      return text.replace(
        /(^|[^A-Za-z/])(km)(?![A-Za-z/])/gi,
        (_m, a, w) => a + cased("mi", w)
      );
    case "celsius":
      return text.replace(/°\s?C(?![A-Za-z])/g, (m) => m.slice(0, -1) + "F");
    case "bar":
      return text.replace(
        /(^|[^A-Za-z])(bar)(?![A-Za-z])/gi,
        (_m, a, w) => a + cased("psi", w)
      );
    default:
      return text;
  }
}
function walk2(list, fn) {
  for (const c of list) {
    fn(c);
    if (c.type === "group") walk2(c.props.children, fn);
  }
}
function convertThemeUnits(source, choice) {
  const theme = JSON.parse(JSON.stringify(source));
  const table = pairs(choice);
  const changed = /* @__PURE__ */ new Set();
  if (!Object.keys(table).length) return { theme, changed: [] };
  const shown = /* @__PURE__ */ new Set();
  walk2(theme.components, (c) => {
    const p = pairOf(c.binding, table);
    if (p) shown.add(p.from);
    if (c.type === "status.panel")
      for (const r of c.props.rows) {
        const rp = pairOf(r.binding, table);
        if (rp) shown.add(rp.from);
      }
  });
  walk2(theme.components, (c) => {
    const before = JSON.stringify(c);
    const pair = pairOf(c.binding, table);
    const conv = (v) => pair ? round6(convert(v, pair.from, pair.to)) : v;
    const zones = (list) => {
      for (const z2 of list) {
        z2.from = conv(z2.from);
        z2.to = conv(z2.to);
      }
    };
    const format = (f) => pair && pair.to === "psi" ? fewerDecimals(f) : f;
    if (pair && c.binding) {
      const b = c.binding;
      const def = getSignal(b.signal);
      const min = conv(b.min ?? def.min);
      const max = conv(b.max ?? def.max);
      b.unit = pair.to;
      if (b.min !== void 0) b.min = min;
      if (b.max !== void 0) b.max = max;
      switch (c.type) {
        case "gauge.arc": {
          const p = c.props;
          if (p.labels.show && p.ticks.major > 0) {
            const s = niceScale(min, max, p.ticks.major, p.labels.every);
            b.min = s.min;
            b.max = s.max;
            p.ticks.major = s.intervals;
            p.labels.every = s.every;
          }
          zones(p.fill.zones);
          p.redline.from = conv(p.redline.from);
          if (p.valueText.unit === pair.from) p.valueText.unit = pair.to;
          p.valueText.format = format(p.valueText.format);
          break;
        }
        case "gauge.bar": {
          const p = c.props;
          if (p.labels.show) {
            if (p.ticks.show && p.ticks.count > 1) {
              const s = niceScale(min, max, p.ticks.count - 1, 1, true);
              b.min = s.min;
              b.max = s.max;
              p.ticks.count = Math.max(2, Math.min(50, s.intervals + 1));
            } else {
              b.min = Math.round(min);
              b.max = Math.round(max);
              if (b.max <= b.min) b.max = b.min + 1;
            }
          }
          zones(p.fill.zones);
          p.marker.value = conv(p.marker.value);
          break;
        }
        case "value.digital":
          if (c.props.unit === pair.from) c.props.unit = pair.to;
          c.props.format = format(c.props.format);
          c.props.label = relabel(c.props.label, pair);
          zones(c.props.zones);
          break;
        case "text":
          c.props.text = relabel(c.props.text, pair);
          c.props.format = format(c.props.format);
          break;
        case "indicator.shiftlights":
          c.props.from = conv(c.props.from);
          c.props.to = conv(c.props.to);
          if (c.props.flashAbove) c.props.flashAbove = conv(c.props.flashAbove);
          break;
        default:
          break;
      }
    }
    if (c.type === "status.panel")
      for (const r of c.props.rows) {
        const rp = pairOf(r.binding, table);
        if (!rp) continue;
        r.binding.unit = rp.to;
        if (r.binding.min !== void 0)
          r.binding.min = round6(convert(r.binding.min, rp.from, rp.to));
        if (r.binding.max !== void 0)
          r.binding.max = round6(convert(r.binding.max, rp.from, rp.to));
        if (r.unit === rp.from) r.unit = rp.to;
        if (rp.to === "psi") r.format = fewerDecimals(r.format);
        r.label = relabel(r.label, rp);
      }
    if (c.type === "text" && !c.binding && c.props.text.length <= 24) {
      let text = c.props.text;
      for (const p of Object.values(table)) {
        if (!p || !shown.has(p.from)) continue;
        if (p.from === "bar" || p.from === "km") {
          if (new RegExp(`(^|\\s)${p.from}$`, "i").test(text.trim())) text = relabel(text, p);
        } else text = relabel(text, p);
      }
      c.props.text = text;
    }
    if (JSON.stringify(c) !== before) changed.add(c.id);
  });
  return { theme, changed: [...changed] };
}

// .cache/idv7lol/packages/theme-compiler/src/glsl.ts
var PRELUDE = `#version 100
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 v_uv;
uniform vec2 u_size;
// The share of the layer's height on the screen: the car app cuts a layer short at the cluster's
// bottom strip and keeps its drawing as it was. Unset (0) is all of it.
uniform float u_keep;
vec2 uvDrawn() { return vec2(v_uv.x, v_uv.y * (u_keep > 0.0 ? u_keep : 1.0)); }
`;
var COMMON = `
vec2 px() { return uvDrawn() * u_size; }
float cov(float d) { return clamp(0.5 - d, 0.0, 1.0); }
vec4 over(vec4 dst, vec4 src) { float a = src.a + dst.a * (1.0 - src.a); return vec4((src.rgb * src.a + dst.rgb * dst.a * (1.0 - src.a)) / max(a, 1e-5), a); }
float sdRoundBox(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
float sdEllipse(vec2 p, vec2 ab) { float k = length(p / ab); return (k - 1.0) * min(ab.x, ab.y); }
float sdSegment(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h); }
const float PI = 3.14159265;
float angDeg(vec2 p) { return degrees(atan(p.y, p.x)); }
`;
var FONT = `
uniform sampler2D u_font;
uniform vec3 u_font_cells; // cols, cellW/cellH, rows
float sdfAt(float code, vec2 g) {
  // only the glyph's own cell: a wider look would take in its neighbours' ink
  if (abs(g.x) > 0.5 * u_font_cells.y || g.y < 0.0 || g.y > 1.0) return 0.0;
  float row = floor(code / u_font_cells.x);
  float col = code - row * u_font_cells.x;
  vec2 uv = vec2((col + 0.5 + g.x / u_font_cells.y) / u_font_cells.x, (row + g.y) / u_font_cells.z);
  return texture2D(u_font, uv).r;
}
float glyphCov(float s, float h) { float w = 2.0 / max(h, 1.0); return smoothstep(0.5 - w, 0.5 + w, s); }
`;
var FLAT_FS = `${PRELUDE}${COMMON}
uniform vec4 u_fill;    // rgba
uniform vec4 u_fill2;   // gradient end colour (alpha 0 = no gradient)
uniform vec4 u_grad;    // angleDeg, enabled, 0, 0
uniform vec4 u_stroke;  // rgba
uniform vec4 u_shape;   // 0 rect | 1 ellipse | 2 line(h) | 3 line(v) | 4 diag | 5 diag-flip, radius, strokeWidth, 0
void main() {
  vec2 p = px();
  vec2 c = u_size * 0.5;
  float d;
  if (u_shape.x < 0.5) d = sdRoundBox(p - c, c, u_shape.y);
  else if (u_shape.x < 1.5) d = sdEllipse(p - c, c);
  else {
    vec2 a, b;
    if (u_shape.x < 2.5) { a = vec2(0.0, c.y); b = vec2(u_size.x, c.y); }
    else if (u_shape.x < 3.5) { a = vec2(c.x, 0.0); b = vec2(c.x, u_size.y); }
    else if (u_shape.x < 4.5) { a = vec2(0.0); b = u_size; }
    else { a = vec2(0.0, u_size.y); b = vec2(u_size.x, 0.0); }
    float dl = sdSegment(p, a, b) - u_shape.z * 0.5;
    gl_FragColor = vec4(u_stroke.rgb, u_stroke.a * cov(dl));
    return;
  }
  vec4 fill = u_fill;
  if (u_grad.y > 0.5) {
    float a = radians(u_grad.x);
    vec2 dir = vec2(cos(a), sin(a));
    float half_ = abs(dir.x) * c.x + abs(dir.y) * c.y;
    float t = clamp((dot(p - c, dir) + half_) / (2.0 * half_), 0.0, 1.0);
    fill = mix(u_fill, u_fill2, t);
  }
  vec4 col = vec4(fill.rgb, fill.a * cov(d));
  if (u_shape.z > 0.0) {
    float ds = abs(d) - u_shape.z * 0.5;
    col = over(col, vec4(u_stroke.rgb, u_stroke.a * cov(ds)));
  }
  gl_FragColor = col;
}
`;
var FLAT_HOLE_FS = `${FLAT_FS.replace("void main() {", "void shape() {")}
uniform vec4 u_hole;    // x, y, w, h of the window, in this layer's pixels
uniform float u_hole_r; // its corner radius
void main() {
  shape();
  vec2 hc = u_hole.zw * 0.5;
  float dh = sdRoundBox(px() - u_hole.xy - hc, hc, u_hole_r);
  gl_FragColor.a *= clamp(0.5 + dh, 0.0, 1.0);
}
`;
var MAP_FS = `${PRELUDE}${COMMON}
uniform vec4 u_fill;
uniform vec4 u_stroke;
uniform vec4 u_shape;   // radius, strokeWidth, 0, 0
uniform float u_on;     // 1: the map shows through
uniform vec4 u_open;    // x, y, w, h of the part the map is drawn in; w 0: all of the window
void main() {
  vec2 c = u_size * 0.5;
  vec2 p = px();
  float d = sdRoundBox(p - c, c, u_shape.x);
  float open = u_on;
  if (u_open.z > 0.0) {
    vec2 q = p - u_open.xy;
    open *= step(0.0, q.x) * step(0.0, q.y) * step(q.x, u_open.z) * step(q.y, u_open.w);
  }
  vec4 col = vec4(u_fill.rgb, u_fill.a * cov(d) * (1.0 - open));
  if (u_shape.y > 0.0) col = over(col, vec4(u_stroke.rgb, u_stroke.a * cov(abs(d + u_shape.y * 0.5) - u_shape.y * 0.5)));
  gl_FragColor = col;
}
`;
var PANEL_FS = `${PRELUDE}${COMMON}
uniform vec4 u_fill;
uniform vec4 u_fill2;
uniform vec4 u_grad;    // angleDeg, enabled
uniform vec4 u_stroke;
uniform vec4 u_shape;   // radius, strokeWidth, 0, 0
uniform vec4 u_div;     // dividerCount, rowHeight, padding, dividerWidth
uniform vec4 u_divc;
void main() {
  vec2 p = px();
  vec2 c = u_size * 0.5;
  float d = sdRoundBox(p - c, c, u_shape.x);
  vec4 fill = u_fill;
  if (u_grad.y > 0.5) {
    float a = radians(u_grad.x);
    vec2 dir = vec2(cos(a), sin(a));
    float half_ = abs(dir.x) * c.x + abs(dir.y) * c.y;
    fill = mix(u_fill, u_fill2, clamp((dot(p - c, dir) + half_) / (2.0 * half_), 0.0, 1.0));
  }
  vec4 col = vec4(fill.rgb, fill.a * cov(d));
  if (u_shape.y > 0.0) col = over(col, vec4(u_stroke.rgb, u_stroke.a * cov(abs(d) - u_shape.y * 0.5)));
  if (u_div.x > 0.5 && p.x > u_div.z && p.x < u_size.x - u_div.z) {
    float row = (p.y - u_div.z) / u_div.y;
    float k = floor(row + 0.5);
    if (k >= 1.0 && k <= u_div.x) {
      float dy = abs(p.y - (u_div.z + k * u_div.y)) - u_div.w * 0.5;
      col = over(col, vec4(u_divc.rgb, u_divc.a * cov(dy)));
    }
  }
  gl_FragColor = col;
}
`;
var ARC_BAND_FS = `${PRELUDE}${COMMON}
uniform vec4 u_arc;    // startDeg, sweepDeg, trackRoundCaps, 0
uniform vec4 u_geo;    // outerR, trackWidth, fillWidth, bandCentreR
uniform float u_value; // 0..1
uniform vec4 u_track;
uniform vec4 u_fill;
uniform vec4 u_fill2;  // gradient end (alpha 0 = none)
uniform vec4 u_red;    // fromNorm, width, placement(0 outer,1 track), enabled
uniform vec4 u_redc;
uniform vec4 u_seg;    // mode(0 solid,1 segments), segments, gapDeg, roundCaps
uniform vec4 u_zone[4];  // from, to (normalised), enabled, 0
uniform vec4 u_zonec[4];
uniform vec4 u_glow;   // enabled, blurPx, 0, 0
uniform vec4 u_glowc;
float arcDist(vec2 p, float r, float a0, float a1, float halfW) {
  // distance to an arc band from angle a0 to a1 (deg, cw), radius r, half width halfW
  float ang = angDeg(p);
  float sweep = a1 - a0;
  float rel = mod(ang - a0, 360.0);
  if (sweep < 0.0) rel = mod(a0 - ang, 360.0);
  float asw = abs(sweep);
  float dr = abs(length(p) - r) - halfW;
  if (rel <= asw) return dr;
  // outside the angular span: distance to the nearest end cap
  float ea = radians(rel - asw < 360.0 - rel ? a1 : a0);
  vec2 e = vec2(cos(ea), sin(ea)) * r;
  return length(p - e) - halfW;
}
float arcDistButt(vec2 p, float r, float a0, float a1, float halfW) {
  // the same band with square ends: the gaps between segments stay open
  float lo = min(a0, a1);
  float span = abs(a1 - a0);
  float rel = mod(angDeg(p) - lo, 360.0);
  float len = length(p);
  float radial = abs(len - r) - halfW;
  float along = rel <= span
    ? -radians(min(rel, span - rel)) * len
    : radians(min(rel - span, 360.0 - rel)) * len;
  return max(radial, along);
}
float bandDist(vec2 p, float r, float a0, float a1, float halfW, float round) {
  return round > 0.5 ? arcDist(p, r, a0, a1, halfW) : arcDistButt(p, r, a0, a1, halfW);
}
void main() {
  vec2 p = px() - u_size * 0.5;
  float a0 = u_arc.x;
  float sw = u_arc.y;
  vec4 col = vec4(0.0);
  // redline outer ring
  if (u_red.w > 0.5 && u_red.z < 0.5 && u_red.x < 1.0) {
    float r = u_geo.x - u_red.y * 0.5;
    float d = arcDistButt(p, r, a0 + sw * u_red.x, a0 + sw, u_red.y * 0.5);
    col = over(col, vec4(u_redc.rgb, u_redc.a * cov(d)));
  }
  // track
  if (u_geo.y > 0.0) {
    float d = bandDist(p, u_geo.w, a0, a0 + sw, u_geo.y * 0.5, u_arc.z);
    col = over(col, vec4(u_track.rgb, u_track.a * cov(d)));
  }
  // redline on track
  if (u_red.w > 0.5 && u_red.z > 0.5 && u_red.x < 1.0) {
    float d = arcDistButt(p, u_geo.w, a0 + sw * u_red.x, a0 + sw, max(u_geo.y, u_red.y) * 0.5);
    col = over(col, vec4(u_redc.rgb, u_redc.a * cov(d)));
  }
  // value fill
  if (u_geo.z > 0.0 && u_value > 0.0005) {
    float ang = angDeg(p);
    float rel = sw >= 0.0 ? mod(ang - a0, 360.0) : mod(a0 - ang, 360.0);
    float n = clamp(rel / abs(sw), 0.0, 1.0);
    vec4 fc = u_fill;
    if (u_fill2.a > 0.0) fc = mix(u_fill, u_fill2, n);
    for (int i = 0; i < 4; i++) {
      if (u_zone[i].z > 0.5 && n >= u_zone[i].x && n < u_zone[i].y) fc = u_zonec[i];
    }
    float d;
    if (u_seg.x < 0.5) {
      d = bandDist(p, u_geo.w, a0, a0 + sw * u_value, u_geo.z * 0.5, u_seg.w);
    } else {
      float segs = max(u_seg.y, 1.0);
      float segSw = sw / segs;
      float idx = floor(rel / abs(segSw));
      float lit = floor(u_value * segs + 0.5);
      if (idx >= lit || rel > abs(sw)) { gl_FragColor = col; return; }
      float g = u_seg.z * 0.5;
      float sa = a0 + segSw * idx + sign(sw) * g;
      float sb = a0 + segSw * (idx + 1.0) - sign(sw) * g;
      d = bandDist(p, u_geo.w, sa, sb, u_geo.z * 0.5, u_seg.w);
    }
    if (u_glow.x > 0.5) {
      float gd = d / max(u_glow.y, 1.0);
      col = over(col, vec4(u_glowc.rgb, u_glowc.a * 0.6 * exp(-gd * gd * 2.0) * step(0.0, d)));
    }
    col = over(col, vec4(fc.rgb, fc.a * cov(d)));
  }
  gl_FragColor = col;
}
`;
var ARC_TICKS_FS = `${PRELUDE}${COMMON}${FONT}
uniform vec4 u_arc;     // startDeg, sweepDeg, 0, 0
uniform vec4 u_ticks;   // major, minor, majorLen, minorLen
uniform vec4 u_tickw;   // majorW, minorW, tickOuterR, redFromNorm (2 = none)
uniform vec4 u_tickc;
uniform vec4 u_minorc;
uniform vec4 u_redc;
uniform vec4 u_labels;  // show, every, labelR, glyphHeightPx
uniform vec4 u_range;   // min, max, divisor, decimals(0)
uniform vec4 u_labelc;
uniform float u_digit_adv; // advance of a digit in glyph heights
float digitCode(float d) { return d; } // codes 0-9 are the digits in the idv7lol atlas
void main() {
  vec2 p = px() - u_size * 0.5;
  float a0 = u_arc.x;
  float sw = u_arc.y;
  vec4 col = vec4(0.0);
  float major = u_ticks.x;
  if (major < 0.5) { gl_FragColor = col; return; }
  float minor = u_ticks.y;
  float total = major * (minor + 1.0);
  float ang = angDeg(p);
  float rel = sw >= 0.0 ? mod(ang - a0, 360.0) : mod(a0 - ang, 360.0);
  float asw = abs(sw);
  // nearest tick index
  float fi = rel / asw * total;
  float i = floor(fi + 0.5);
  if (i >= 0.0 && i <= total && rel <= asw + 2.0) {
    bool isMajor = mod(i, minor + 1.0) < 0.5;
    float len = isMajor ? u_ticks.z : u_ticks.w;
    float wdt = isMajor ? u_tickw.x : u_tickw.y;
    float ta = radians(a0 + sw * (i / total));
    vec2 dir = vec2(cos(ta), sin(ta));
    vec2 a = dir * u_tickw.z;
    vec2 b = dir * (u_tickw.z - len);
    float d = sdSegment(p, a, b) - wdt * 0.5;
    vec4 tc = isMajor ? u_tickc : u_minorc;
    if ((i / total) >= u_tickw.w) tc = u_redc;
    if (len > 0.0 && wdt > 0.0) col = over(col, vec4(tc.rgb, tc.a * cov(d)));
  }
  // numerals at major ticks
  if (u_labels.x > 0.5) {
    // Past either end of the arc, the nearest end's numeral still owns the pixel,
    // so the first and last numerals aren't cut along the arc's edge.
    float lrel = rel <= asw ? rel : (rel - asw < 360.0 - rel ? asw : 0.0);
    float mi = floor(lrel / asw * major + 0.5);
    if (mi >= 0.0 && mi <= major && mod(mi, u_labels.y) < 0.5) {
      float la = radians(a0 + sw * (mi / major));
      vec2 centre = vec2(cos(la), sin(la)) * u_labels.z;
      float h = u_labels.w;
      float v = (u_range.x + (u_range.y - u_range.x) * (mi / major)) / u_range.z;
      v = floor(abs(v) + 0.5);
      float digits = v >= 1000.0 ? 4.0 : v >= 100.0 ? 3.0 : v >= 10.0 ? 2.0 : 1.0;
      float adv = u_digit_adv * h;
      float x0 = centre.x - digits * adv * 0.5;
      vec2 q = p - vec2(x0, centre.y - h * 0.5);
      if (q.x >= 0.0 && q.x < digits * adv && q.y >= 0.0 && q.y < h) {
        float k = floor(q.x / adv);
        float pw = pow(10.0, digits - 1.0 - k);
        float dig = mod(floor(v / pw), 10.0);
        vec2 g = vec2((q.x - k * adv) / h - u_digit_adv * 0.5, q.y / h);
        float s = sdfAt(digitCode(dig), g);
        col = over(col, vec4(u_labelc.rgb, u_labelc.a * glyphCov(s, h)));
      }
    }
  }
  gl_FragColor = col;
}
`;
var NEEDLE_FS = `${PRELUDE}${COMMON}
uniform float u_angle;  // deg
uniform vec4 u_needle;  // lengthPx, tailPx, widthPx, shape(0 tapered,1 bar,2 arrow)
uniform vec4 u_color;
uniform vec4 u_cap;     // radiusPx, show, 0, 0
uniform vec4 u_capc;
uniform vec4 u_shadow;  // enabled, blurPx, 0, 0
void main() {
  vec2 p = px() - u_size * 0.5;
  float a = radians(u_angle);
  mat2 rot = mat2(cos(a), -sin(a), sin(a), cos(a)); // columns: turns p back by a
  vec2 q = rot * p; // needle along +x
  float len = u_needle.x;
  float tail = u_needle.y;
  float hw = u_needle.z * 0.5;
  float d;
  if (u_needle.w < 0.5) {
    float t = clamp((q.x + tail) / (len + tail), 0.0, 1.0);
    float w = mix(hw, 0.6, t);
    d = max(abs(q.y) - w, max(-tail - q.x, q.x - len));
  } else if (u_needle.w < 1.5) {
    d = max(abs(q.y) - hw, max(-tail - q.x, q.x - len));
  } else {
    float t = clamp((q.x + tail) / (len * 0.8 + tail), 0.0, 1.0);
    float w = q.x < len * 0.8 ? mix(hw, hw * 1.6, t) : hw * 1.6 * (len - q.x) / (len * 0.2);
    d = max(abs(q.y) - w, max(-tail - q.x, q.x - len));
  }
  vec4 col = vec4(0.0);
  if (u_shadow.x > 0.5) {
    float sd = d / max(u_shadow.y, 1.0);
    col = over(col, vec4(0.0, 0.0, 0.0, 0.5 * exp(-sd * sd * 2.0)));
  }
  col = over(col, vec4(u_color.rgb, u_color.a * cov(d)));
  if (u_cap.y > 0.5) col = over(col, vec4(u_capc.rgb, u_capc.a * cov(length(p) - u_cap.x)));
  gl_FragColor = col;
}
`;
var BAR_FS = `${PRELUDE}${COMMON}
uniform vec4 u_geo;     // orientation(0 h,1 v), direction(0 fwd,1 rev), trackRadius, fillRadius
uniform float u_value;  // 0..1
uniform vec4 u_track;   // rgba (alpha 0 hides)
uniform vec4 u_fill;
uniform vec4 u_fill2;
uniform vec4 u_seg;     // mode, segments, gapPx, 0
uniform vec4 u_zone[4];
uniform vec4 u_zonec[4];
uniform vec4 u_marker;  // show, norm, widthPx, 0
uniform vec4 u_markerc;
uniform vec4 u_stroke;  // rgba
uniform vec4 u_strokew; // widthPx, 0,0,0
uniform vec4 u_glow;
uniform vec4 u_glowc;
void main() {
  vec2 p = px();
  vec2 c = u_size * 0.5;
  bool horiz = u_geo.x < 0.5;
  float L = horiz ? u_size.x : u_size.y;
  float along = horiz ? p.x : (u_size.y - p.y);
  if (u_geo.y > 0.5) along = L - along;
  float n = along / L;
  vec4 col = vec4(0.0);
  float dt = sdRoundBox(p - c, c, u_geo.z);
  if (u_track.a > 0.0) col = over(col, vec4(u_track.rgb, u_track.a * cov(dt)));
  if (u_strokew.x > 0.0) col = over(col, vec4(u_stroke.rgb, u_stroke.a * cov(abs(dt) - u_strokew.x * 0.5)));
  if (u_value > 0.0005) {
    vec4 fc = u_fill2.a > 0.0 ? mix(u_fill, u_fill2, n) : u_fill;
    for (int i = 0; i < 4; i++) if (u_zone[i].z > 0.5 && n >= u_zone[i].x && n < u_zone[i].y) fc = u_zonec[i];
    float d;
    if (u_seg.x < 0.5) {
      float f0 = 0.0, f1 = u_value * L;
      float mid = (f0 + f1) * 0.5, half_ = (f1 - f0) * 0.5;
      vec2 q = horiz ? vec2(along - mid, p.y - c.y) : vec2(p.x - c.x, along - mid);
      vec2 b = horiz ? vec2(half_, c.y) : vec2(c.x, half_);
      d = sdRoundBox(q, b, min(u_geo.w, min(b.x, b.y)));
    } else {
      float segs = max(u_seg.y, 1.0);
      float segL = L / segs;
      float idx = floor(along / segL);
      float lit = floor(u_value * segs + 0.5);
      if (idx >= lit) { gl_FragColor = col; return; }
      float s0 = idx * segL + u_seg.z * 0.5, s1 = (idx + 1.0) * segL - u_seg.z * 0.5;
      float mid = (s0 + s1) * 0.5, half_ = (s1 - s0) * 0.5;
      vec2 q = horiz ? vec2(along - mid, p.y - c.y) : vec2(p.x - c.x, along - mid);
      vec2 b = horiz ? vec2(half_, c.y) : vec2(c.x, half_);
      d = sdRoundBox(q, b, min(3.0, min(b.x, b.y)));
    }
    if (u_glow.x > 0.5) { float gd = d / max(u_glow.y, 1.0); col = over(col, vec4(u_glowc.rgb, u_glowc.a * 0.6 * exp(-gd * gd * 2.0) * step(0.0, d))); }
    col = over(col, vec4(fc.rgb, fc.a * cov(d)));
  }
  if (u_marker.x > 0.5) {
    float m = u_marker.y * L;
    float d = abs(along - m) - u_marker.z * 0.5;
    col = over(col, vec4(u_markerc.rgb, u_markerc.a * cov(d)));
  }
  gl_FragColor = col;
}
`;
var BAR_TICKS_FS = `${PRELUDE}${COMMON}${FONT}
uniform vec4 u_geo;     // orientation, direction, barOffsetPx (inset of the bar inside this layer, along the cross axis), barCrossPx (bar thickness)
uniform vec4 u_bar;     // barStartPx (along axis), barLengthPx, 0, 0
uniform vec4 u_ticks;   // show, count, lenPx, widthPx
uniform vec4 u_side;    // before(0/1), after(0/1), 0, 0
uniform vec4 u_tickc;
uniform vec4 u_labels;  // show, count, glyphHeightPx, offsetPx
uniform vec4 u_range;   // min, max, divisor, 0
uniform vec4 u_labelc;
uniform float u_digit_adv;
void main() {
  vec2 p = px();
  bool horiz = u_geo.x < 0.5;
  float along = horiz ? p.x : (u_size.y - p.y);
  float cross = horiz ? p.y : p.x;
  float L = u_bar.y;
  float a = along - u_bar.x;
  float nrm = a / L;
  if (u_geo.y > 0.5) nrm = 1.0 - nrm;
  vec4 col = vec4(0.0);
  if (u_ticks.x > 0.5 && u_ticks.y > 1.5) {
    float cnt = u_ticks.y - 1.0;
    float i = floor(nrm * cnt + 0.5);
    float ta = (u_geo.y > 0.5 ? 1.0 - i / cnt : i / cnt) * L + u_bar.x;
    float da = abs(along - ta) - u_ticks.w * 0.5;
    float c0 = u_geo.z, c1 = u_geo.z + u_geo.w;
    float dc = 1e9;
    if (u_side.x > 0.5) dc = min(dc, max(c0 - u_ticks.z - cross, cross - c0));
    if (u_side.y > 0.5) dc = min(dc, max(c1 - cross, cross - c1 - u_ticks.z));
    float d = max(da, dc);
    if (i >= 0.0 && i <= cnt) col = over(col, vec4(u_tickc.rgb, u_tickc.a * cov(d)));
  }
  if (u_labels.x > 0.5 && u_labels.y > 1.5) {
    float cnt = u_labels.y - 1.0;
    float i = floor(nrm * cnt + 0.5);
    if (i >= 0.0 && i <= cnt) {
      float h = u_labels.z;
      float ta = (u_geo.y > 0.5 ? 1.0 - i / cnt : i / cnt) * L + u_bar.x;
      float v = floor(abs((u_range.x + (u_range.y - u_range.x) * (i / cnt)) / u_range.z) + 0.5);
      float digits = v >= 1000.0 ? 4.0 : v >= 100.0 ? 3.0 : v >= 10.0 ? 2.0 : 1.0;
      float adv = u_digit_adv * h;
      float lc = u_geo.z + u_geo.w + u_labels.w; // label centre on the cross axis (after side)
      vec2 q;
      if (horiz) q = vec2(along - (ta - digits * adv * 0.5), p.y - (lc - h * 0.5));
      else q = vec2(p.x - lc, (u_size.y - p.y) - (ta + h * 0.5)) * vec2(1.0, -1.0);
      if (q.x >= 0.0 && q.x < digits * adv && q.y >= 0.0 && q.y < h) {
        float k = floor(q.x / adv);
        float dig = mod(floor(v / pow(10.0, digits - 1.0 - k)), 10.0);
        vec2 g = vec2((q.x - k * adv) / h - u_digit_adv * 0.5, q.y / h);
        col = over(col, vec4(u_labelc.rgb, u_labelc.a * glyphCov(sdfAt(dig, g), h)));
      }
    }
  }
  gl_FragColor = col;
}
`;
var TEXT_FS = `${PRELUDE}${COMMON}${FONT}
uniform vec4 u_text[8];
uniform vec4 u_x[8];
uniform vec4 u_color;
uniform vec4 u_color2;
uniform vec4 u_glow;    // rgb, strength
uniform float u_scale2; // size of secondary glyphs relative to the line height
float lane(vec4 v, float l) { return l < 0.5 ? v.x : l < 1.5 ? v.y : l < 2.5 ? v.z : v.w; }
void main() {
  float h = u_size.y;
  vec2 g = px() / h;   // in glyph heights
  float best = 0.0; float bestSec = 0.0;
  float second = 0.0; float secondSec = 0.0;
  for (int i = 0; i < 8; i++) {
    for (int l = 0; l < 4; l++) {
      float code = lane(u_text[i], float(l));
      if (code < 0.0) continue;
      float sec = code >= 1000.0 ? 1.0 : 0.0;
      float c = code - sec * 1000.0;
      float cx = lane(u_x[i], float(l));
      float sc = sec > 0.5 ? u_scale2 : 1.0;
      vec2 q = vec2((g.x - cx) / sc, 1.0 - (1.0 - g.y) / sc);
      if (abs(q.x) > 0.6 || q.y < -0.05 || q.y > 1.05) continue;
      float s = sdfAt(c, q);
      if (s > best) { second = best; secondSec = bestSec; best = s; bestSec = sec; }
      else if (s > second) { second = s; secondSec = sec; }
    }
  }
  float a = glyphCov(best, h);
  vec4 c = bestSec > 0.5 ? u_color2 : u_color;
  vec4 col = vec4(c.rgb, c.a * a);
  if (u_glow.w > 0.0) {
    float ga = smoothstep(0.2, 0.5, best) * u_glow.w * (1.0 - a);
    col = over(vec4(u_glow.rgb, ga), col);
  }
  gl_FragColor = col;
}
`;
var SHIFTLIGHTS_FS = `${PRELUDE}${COMMON}
uniform vec4 u_cfg;      // count, shape(0 circle,1 rect,2 pill), gapPx, glow
uniform float u_lit;     // lit count
uniform float u_flash;   // 1 = all on (flash phase), 0 = normal, -1 = all off (flash phase)
uniform float u_sym;     // symmetric
uniform vec4 u_colors[32];
uniform vec4 u_off;
void main() {
  vec2 p = px();
  float n = max(u_cfg.x, 1.0);
  float cellW = (u_size.x - u_cfg.z * (n - 1.0)) / n;
  float i = floor(p.x / (cellW + u_cfg.z));
  if (i < 0.0 || i >= n) { gl_FragColor = vec4(0.0); return; }
  float x0 = i * (cellW + u_cfg.z);
  bool on;
  if (u_flash > 0.5) on = true;
  else if (u_flash < -0.5) on = false;
  else if (u_sym > 0.5) { float fromEdge = min(i, n - 1.0 - i); float pairs = ceil(n / 2.0); on = fromEdge < ceil(u_lit / n * pairs); }
  else on = i < u_lit;
  vec4 c = u_off;
  if (on) { for (int k = 0; k < 32; k++) if (float(k) == i) c = u_colors[k]; }
  float size = min(cellW, u_size.y);
  float d;
  if (u_cfg.y < 0.5) d = length(p - vec2(x0 + cellW * 0.5, u_size.y * 0.5)) - size * 0.5;
  else if (u_cfg.y < 1.5) d = sdRoundBox(p - vec2(x0 + cellW * 0.5, u_size.y * 0.5), vec2(cellW, u_size.y) * 0.5, 2.0);
  else d = sdRoundBox(p - vec2(x0 + cellW * 0.5, u_size.y * 0.5), vec2(cellW, u_size.y) * 0.5, min(cellW, u_size.y) * 0.5);
  vec4 col = vec4(0.0);
  if (on && u_cfg.w > 0.5) { float gd = d / (size * 0.35); col = over(col, vec4(c.rgb, c.a * 0.55 * exp(-gd * gd) * step(0.0, d))); }
  col = over(col, vec4(c.rgb, c.a * cov(d)));
  gl_FragColor = col;
}
`;
var TELLTALE_FS = `${PRELUDE}${COMMON}${FONT}
uniform float u_icon;  // 0 turn-left,1 turn-right,2 high-beam,3 low-beam,4 fog-rear,5 parking-brake,6 cruise,7 battery,8 fuel,9 engine,10 oil,11 coolant,12 snowflake
uniform vec4 u_color;
uniform float u_code_p; // atlas code of 'P'
float sdBox(vec2 p, vec2 c, vec2 b) { vec2 q = abs(p - c) - b; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0); }
float sdArrow(vec2 p, float dir) {
  // shaft + head, pointing right for dir 1, left for dir -1, in a 100 box
  p.x = 50.0 + (p.x - 50.0) * dir;
  float shaft = sdBox(p, vec2(28.0, 50.0), vec2(22.0, 15.0));
  vec2 q = p - vec2(50.0, 50.0);
  float head = max(abs(q.y) - (45.0 - q.x) , -q.x); // triangle from x=50 to 95
  return min(shaft, head);
}
float sdRing(vec2 p, vec2 c, float r, float w) { return abs(length(p - c) - r) - w * 0.5; }
void main() {
  vec2 p = px() / u_size * 100.0;
  float s = min(u_size.x, u_size.y) / 100.0; // px per unit
  float d = 1e9;
  float ic = u_icon;
  if (ic < 0.5) d = sdArrow(p, -1.0);
  else if (ic < 1.5) d = sdArrow(p, 1.0);
  else if (ic < 4.5) {
    // headlamp: D shape (half disc) + rays
    vec2 q = p - vec2(58.0, 50.0);
    float disc = max(length(q) - 30.0, -q.x);
    float ring = max(abs(length(q) - 30.0) - 3.5, -q.x);
    float flat_ = sdBox(p, vec2(58.0, 50.0), vec2(3.5, 30.0));
    d = min(ring, flat_);
    for (int k = 0; k < 4; k++) {
      float y = 26.0 + float(k) * 16.0;
      float slope = ic < 2.5 ? 0.0 : 8.0; // low beam rays slope down
      float r = sdSegment(p, vec2(44.0, y), vec2(12.0, y + slope)) - 3.0;
      d = min(d, r);
    }
    if (ic > 3.5) d = min(d, sdSegment(p, vec2(22.0, 15.0), vec2(28.0, 85.0)) - 2.5);
    d = min(d, disc + 1e9 * 0.0 + 1e9); // keep outline only
  }
  else if (ic < 5.5) {
    d = sdRing(p, vec2(50.0), 36.0, 7.0);
    float lb = max(sdRing(p, vec2(50.0), 46.0, 7.0), -(abs(p.y - 50.0) - 0.0) );
    float arcs = max(sdRing(p, vec2(50.0), 46.0, 7.0), -(abs(p.y - 50.0) - 30.0)); // keep side arcs where |y-50|>30? invert
    arcs = max(sdRing(p, vec2(50.0), 46.0, 7.0), (abs(p.y - 50.0) - 28.0) * -1.0 > 0.0 ? 1e9 : -1e9);
    d = min(d, max(sdRing(p, vec2(50.0), 46.0, 7.0), abs(p.y - 50.0) - 26.0));
    // 'P' from the atlas
    vec2 g = vec2((p.x - 50.0) / 44.0, (p.y - 28.0) / 44.0);
    float sp = sdfAt(u_code_p, g);
    float pa = glyphCov(sp, 44.0 * s);
    vec4 col = vec4(u_color.rgb, u_color.a * cov(d * s));
    col = over(col, vec4(u_color.rgb, u_color.a * pa));
    gl_FragColor = col; return;
  }
  else if (ic < 6.5) {
    d = max(sdRing(p, vec2(50.0, 55.0), 36.0, 7.0), -(p.y - 55.0 - 20.0) * -1.0 > 0.0 ? 1e9 : -1e9);
    d = max(sdRing(p, vec2(50.0, 55.0), 36.0, 7.0), 55.0 + 22.0 - p.y > 0.0 ? -1e9 : 1e9);
    d = min(d, sdSegment(p, vec2(50.0, 55.0), vec2(72.0, 35.0)) - 3.0);
    d = min(d, sdSegment(p, vec2(22.0, 90.0), vec2(78.0, 90.0)) - 3.0);
  }
  else if (ic < 7.5) {
    d = abs(sdBox(p, vec2(50.0, 55.0), vec2(38.0, 25.0))) - 3.5;
    d = min(d, sdBox(p, vec2(30.0, 25.0), vec2(8.0, 5.0)));
    d = min(d, sdBox(p, vec2(70.0, 25.0), vec2(8.0, 5.0)));
    d = min(d, sdBox(p, vec2(31.0, 55.0), vec2(9.0, 3.0)));
    d = min(d, sdBox(p, vec2(69.0, 55.0), vec2(9.0, 3.0)));
    d = min(d, sdBox(p, vec2(69.0, 55.0), vec2(3.0, 9.0)));
  }
  else if (ic < 8.5) {
    d = abs(sdBox(p, vec2(37.5, 55.0), vec2(22.5, 35.0))) - 3.5;
    d = min(d, sdBox(p, vec2(37.5, 39.0), vec2(15.5, 11.0)));
    d = min(d, sdSegment(p, vec2(60.0, 40.0), vec2(75.0, 40.0)) - 3.0);
    d = min(d, sdSegment(p, vec2(75.0, 40.0), vec2(82.0, 50.0)) - 3.0);
    d = min(d, sdSegment(p, vec2(82.0, 50.0), vec2(82.0, 78.0)) - 3.0);
    d = min(d, sdBox(p, vec2(37.5, 90.0), vec2(27.5, 4.0)));
  }
  else if (ic < 9.5) {
    d = sdBox(p, vec2(55.0, 55.0), vec2(25.0, 25.0));
    d = min(d, sdBox(p, vec2(52.0, 26.0), vec2(8.0, 5.0)));
    d = min(d, sdBox(p, vec2(16.0, 45.0), vec2(8.0, 5.0)));
    d = min(d, sdBox(p, vec2(85.0, 56.0), vec2(6.0, 14.0)));
    d = min(d, sdBox(p, vec2(30.0, 75.0), vec2(6.0, 8.0)));
  }
  else if (ic < 10.5) {
    d = sdBox(p, vec2(50.0, 58.0), vec2(30.0, 13.0));
    d = min(d, sdSegment(p, vec2(80.0, 50.0), vec2(90.0, 60.0)) - 4.0);
    d = min(d, sdBox(p, vec2(45.0, 38.0), vec2(5.0, 8.0)));
    d = min(d, sdBox(p, vec2(45.0, 31.0), vec2(15.0, 3.0)));
    d = min(d, length(p - vec2(12.0, 66.0)) - 5.0);
  }
  else if (ic < 11.5) {
    d = abs(sdBox(p, vec2(50.0, 40.0), vec2(8.0, 25.0))) - 3.0;
    d = min(d, length(p - vec2(50.0, 70.0)) - 12.0);
    for (int k = 0; k < 2; k++) {
      float y = 86.0 + float(k) * 8.0;
      float wave = sin(p.x * 0.63) * 4.0;
      float wd = max(abs(p.y - (y + wave)) - 2.0, abs(p.x - 50.0) - 40.0);
      d = min(d, wd);
    }
  }
  else {
    for (int k = 0; k < 3; k++) {
      float a = float(k) * PI / 3.0;
      vec2 dir = vec2(cos(a), sin(a)) * 40.0;
      d = min(d, sdSegment(p, vec2(50.0) - dir, vec2(50.0) + dir) - 3.5);
    }
  }
  gl_FragColor = vec4(u_color.rgb, u_color.a * cov(d * s));
}
`;
var SPRITE_FS = `${PRELUDE}
uniform sampler2D u_atlas;
uniform vec2 u_cells;   // columns, rows
uniform vec2 u_texel;   // half a texel of a cell, to stop neighbours bleeding in
uniform float u_frame;
uniform float u_opacity;
void main() {
  float f = floor(u_frame + 0.5);
  // Row first, with half a frame of margin, so mediump rounding can't pick the wrong row.
  float row = floor((f + 0.5) / u_cells.x);
  vec2 cell = vec2(f - row * u_cells.x, row);
  vec2 uv = (cell + clamp(uvDrawn(), u_texel, vec2(1.0) - u_texel)) / u_cells;
  vec4 c = texture2D(u_atlas, uv);
  gl_FragColor = vec4(c.rgb, c.a * u_opacity);
}
`;
var MASK_FS = `${PRELUDE}${COMMON}
uniform sampler2D u_mask;
uniform vec4 u_color;
void main() {
  float a = texture2D(u_mask, uvDrawn()).r;
  gl_FragColor = vec4(u_color.rgb, u_color.a * a);
}
`;
var NEEDLE_IMAGE_FS = `${PRELUDE}${COMMON}
uniform sampler2D u_tex;
uniform float u_angle;  // deg
uniform vec4 u_nrect;   // tailPx, lengthPx, halfHeightPx, 0
uniform vec4 u_cap;     // radiusPx, show, 0, 0
uniform vec4 u_capc;
void main() {
  vec2 p = px() - u_size * 0.5;
  float a = radians(u_angle);
  mat2 rot = mat2(cos(a), -sin(a), sin(a), cos(a)); // columns: turns p back by a
  vec2 q = rot * p; // needle along +x
  vec2 uv = vec2((q.x + u_nrect.x) / (u_nrect.x + u_nrect.y), (q.y + u_nrect.z) / (2.0 * u_nrect.z));
  vec4 col = vec4(0.0);
  if (uv.x >= 0.0 && uv.x <= 1.0 && uv.y >= 0.0 && uv.y <= 1.0) col = texture2D(u_tex, uv);
  if (u_cap.y > 0.5) col = over(col, vec4(u_capc.rgb, u_capc.a * cov(length(p) - u_cap.x)));
  gl_FragColor = col;
}
`;
var BAND_FS = `${PRELUDE}
uniform vec4 u_notch; // x from, x to, the band's height there (px), 0
void main() {
  vec2 p = uvDrawn() * u_size;
  if (p.x >= u_notch.x && p.x < u_notch.y && p.y > u_notch.z) { gl_FragColor = vec4(0.0); return; }
  gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
}
`;
var SHADERS = {
  band: BAND_FS,
  mask: MASK_FS,
  "needle-image": NEEDLE_IMAGE_FS,
  sprite: SPRITE_FS,
  flat: FLAT_FS,
  "flat-hole": FLAT_HOLE_FS,
  map: MAP_FS,
  panel: PANEL_FS,
  "arc-band": ARC_BAND_FS,
  "arc-ticks": ARC_TICKS_FS,
  needle: NEEDLE_FS,
  bar: BAR_FS,
  "bar-ticks": BAR_TICKS_FS,
  text: TEXT_FS,
  shiftlights: SHIFTLIGHTS_FS,
  telltale: TELLTALE_FS
};
var RESERVED = ["u_mvp", "u_mv", "u_m", "u_v", "u_p", "u_normal"];
function declaredUniforms(src) {
  const out = [];
  const re = /uniform\s+\w+\s+(\w+)(\[\d+\])?\s*;/g;
  let m;
  while (m = re.exec(src)) out.push(m[1]);
  return out;
}
function uniformVectors(src) {
  const re = /uniform\s+(\w+)\s+\w+(?:\[(\d+)\])?\s*;/g;
  let total = 0;
  let m;
  while (m = re.exec(src)) {
    const type = m[1];
    if (type.startsWith("sampler")) continue;
    const per = type === "mat4" ? 4 : type === "mat3" ? 3 : type === "mat2" ? 2 : 1;
    total += per * (m[2] ? Number(m[2]) : 1);
  }
  return total;
}
var MAX_UNIFORM_VECTORS = 48;
function lintShader(src) {
  const problems = [];
  if (!src.startsWith("#version 100")) problems.push("must start with #version 100");
  if (!/precision\s+(highp|mediump)\s+float/.test(src))
    problems.push("must declare float precision");
  for (const r of RESERVED)
    if (new RegExp(`\\b${r}\\b`).test(src)) problems.push(`uses reserved uniform ${r}`);
  const names = declaredUniforms(src);
  if (names.length > 32) problems.push(`declares ${names.length} uniforms (max 32)`);
  const vectors = uniformVectors(src);
  if (vectors > MAX_UNIFORM_VECTORS)
    problems.push(`takes ${vectors} uniform vectors (max ${MAX_UNIFORM_VECTORS})`);
  if (/\bbreak\s*;/.test(src)) problems.push("leaves a loop with break");
  return problems;
}

// .cache/idv7lol/packages/theme-engine/src/math.ts
var DEG = Math.PI / 180;
function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}
function normalize(v, min, max) {
  if (max === min) return 0;
  return clamp((v - min) / (max - min), 0, 1);
}
function polar(cx, cy, r, angleDeg) {
  const a = angleDeg * DEG;
  return { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r };
}
function anchorFraction(anchor2) {
  switch (anchor2) {
    case "top-left":
      return { fx: 0, fy: 0 };
    case "top":
      return { fx: 0.5, fy: 0 };
    case "top-right":
      return { fx: 1, fy: 0 };
    case "left":
      return { fx: 0, fy: 0.5 };
    case "center":
      return { fx: 0.5, fy: 0.5 };
    case "right":
      return { fx: 1, fy: 0.5 };
    case "bottom-left":
      return { fx: 0, fy: 1 };
    case "bottom":
      return { fx: 0.5, fy: 1 };
    case "bottom-right":
      return { fx: 1, fy: 1 };
  }
}

// .cache/idv7lol/packages/theme-engine/src/easing.ts
var c1 = 1.70158;
var c3 = c1 + 1;
var c4 = 2 * Math.PI / 3;

// .cache/idv7lol/packages/theme-engine/src/color.ts
var NAMED = {
  transparent: { r: 0, g: 0, b: 0, a: 0 }
};
function hexChannel(s) {
  return parseInt(s.length === 1 ? s + s : s, 16);
}
function parseColor(input2) {
  const s = input2.trim();
  if (NAMED[s]) return NAMED[s];
  if (s.startsWith("#")) {
    const h = s.slice(1);
    if (h.length === 3 || h.length === 4) {
      return {
        r: hexChannel(h[0]),
        g: hexChannel(h[1]),
        b: hexChannel(h[2]),
        a: h.length === 4 ? hexChannel(h[3]) / 255 : 1
      };
    }
    if (h.length === 6 || h.length === 8) {
      return {
        r: hexChannel(h.slice(0, 2)),
        g: hexChannel(h.slice(2, 4)),
        b: hexChannel(h.slice(4, 6)),
        a: h.length === 8 ? hexChannel(h.slice(6, 8)) / 255 : 1
      };
    }
  }
  const m = /^(rgba?|hsla?)\(([^)]*)\)$/.exec(s);
  if (m) {
    const parts = m[2].split(/[\s,/]+/).filter(Boolean).map(
      (p) => p.endsWith("%") ? { v: parseFloat(p), pct: true } : { v: parseFloat(p), pct: false }
    );
    if (m[1].startsWith("rgb") && parts.length >= 3) {
      const ch = (p) => p.pct ? p.v / 100 * 255 : p.v;
      const a = parts[3] ? parts[3].pct ? parts[3].v / 100 : parts[3].v : 1;
      return { r: ch(parts[0]), g: ch(parts[1]), b: ch(parts[2]), a };
    }
    if (m[1].startsWith("hsl") && parts.length >= 3) {
      const a = parts[3] ? parts[3].pct ? parts[3].v / 100 : parts[3].v : 1;
      return { ...hslToRgb(parts[0].v, parts[1].v / 100, parts[2].v / 100), a };
    }
  }
  return { r: 255, g: 0, b: 255, a: 1 };
}
function hslToRgb(h, s, l) {
  const hh = (h % 360 + 360) % 360 / 360;
  if (s === 0) {
    const v = Math.round(l * 255);
    return { r: v, g: v, b: v };
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const f = (t) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  return {
    r: Math.round(f(hh + 1 / 3) * 255),
    g: Math.round(f(hh) * 255),
    b: Math.round(f(hh - 1 / 3) * 255)
  };
}
function toHex(c) {
  const r = Math.round(Math.max(0, Math.min(255, c.r)));
  const g = Math.round(Math.max(0, Math.min(255, c.g)));
  const b = Math.round(Math.max(0, Math.min(255, c.b)));
  const a = Math.round(Math.max(0, Math.min(1, c.a)) * 255);
  return a >= 255 ? `#${hex22(r)}${hex22(g)}${hex22(b)}` : `#${hex22(r)}${hex22(g)}${hex22(b)}${hex22(a)}`;
}
function hex22(n) {
  return n.toString(16).padStart(2, "0");
}
function isToken(c) {
  return c.startsWith("$");
}
function resolveColor(c, palette) {
  if (isToken(c)) {
    return palette.colors[c.slice(1)] ?? "#ff00ff";
  }
  return c;
}
function luminance(c) {
  const f = (v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
}
function contrastRatio(a, b) {
  const la = luminance(a);
  const lb = luminance(b);
  const [hi, lo] = la > lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

// .cache/idv7lol/packages/theme-engine/src/format.ts
var cache2 = /* @__PURE__ */ new Map();
function parseFormat(fmt) {
  const cached2 = cache2.get(fmt);
  if (cached2) return cached2;
  const m = /^(.*?)(\+?)(0[0,]*)(?:\.(0+))?(.*)$/s.exec(fmt);
  let parsed;
  if (!m) {
    parsed = {
      prefix: "",
      suffix: fmt,
      decimals: 0,
      minIntegerDigits: 1,
      forceSign: false,
      thousands: false
    };
  } else {
    const intPart = m[3];
    parsed = {
      prefix: m[1],
      forceSign: m[2] === "+",
      minIntegerDigits: intPart.replace(/,/g, "").length,
      thousands: intPart.includes(","),
      decimals: m[4]?.length ?? 0,
      suffix: m[5]
    };
  }
  cache2.set(fmt, parsed);
  return parsed;
}
function formatNumber(value, fmt = "0") {
  const f = parseFormat(fmt);
  if (!Number.isFinite(value)) return `${f.prefix}--${f.suffix}`;
  const rounded = Math.abs(value).toFixed(f.decimals);
  const [intRaw, frac] = rounded.split(".");
  let int2 = intRaw.padStart(f.minIntegerDigits, "0");
  if (f.thousands) int2 = int2.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const negative = value < 0 && Number(rounded) !== 0;
  const sign = negative ? "-" : f.forceSign ? "+" : "";
  return `${f.prefix}${sign}${int2}${frac ? "." + frac : ""}${f.suffix}`;
}

// .cache/idv7lol/packages/theme-engine/src/state.ts
function collectSignals(components, out = /* @__PURE__ */ new Set()) {
  const fromCondition = (c) => {
    if (!c) return;
    if ("all" in c) c.all.forEach(fromCondition);
    else if ("any" in c) c.any.forEach(fromCondition);
    else if ("not" in c) fromCondition(c.not);
    else out.add(c.signal);
  };
  for (const c of components) {
    if (c.binding) out.add(c.binding.signal);
    fromCondition(c.visibleWhen);
    for (const a of c.animations) {
      if (a.trigger.on === "change") out.add(a.trigger.signal);
      else if ("condition" in a.trigger) fromCondition(a.trigger.condition);
    }
    if (c.type === "status.panel") for (const r of c.props.rows) out.add(r.binding.signal);
    if (c.type === "indicator.gear") out.add(c.props.modeSignal);
    if (c.type === "image" && c.props.speedFrom) out.add(c.props.speedFrom.signal);
    if (c.type === "clock")
      ["time.hours", "time.minutes", "time.seconds"].forEach((s) => out.add(s));
    if (c.type === "group") collectSignals(c.props.children, out);
  }
  return out;
}

// .cache/idv7lol/packages/theme-engine/src/mask.ts
function maskOf(rgba) {
  const n = rgba.length >> 2;
  let opaque = true;
  for (let i = 0; i < n; i++)
    if (rgba[i * 4 + 3] < 250) {
      opaque = false;
      break;
    }
  const out = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    if (opaque) {
      const l = 0.2126 * rgba[i * 4] + 0.7152 * rgba[i * 4 + 1] + 0.0722 * rgba[i * 4 + 2];
      out[i] = 255 - Math.round(l);
    } else out[i] = rgba[i * 4 + 3];
  }
  return out;
}

// .cache/idv7lol/packages/theme-engine/src/image-edits.ts
function createRaster(width, height) {
  return { width, height, data: new Uint8ClampedArray(width * height * 4) };
}
var smooth = (a, b, v) => {
  if (a === b) return v < a ? 0 : 1;
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
function colorKeyMask(src, key, mask) {
  const c = parseColor(key.color);
  const maxDist = Math.sqrt(3) * 255;
  const inner = key.tolerance / 100 * maxDist;
  const outer = inner + key.softness / 100 * maxDist * 0.5 + 1;
  const d = src.data;
  for (let i = 0, n = 0; n < mask.length; n++, i += 4) {
    const dr = d[i] - c.r;
    const dg = d[i + 1] - c.g;
    const db = d[i + 2] - c.b;
    const dist = Math.sqrt(dr * dr + dg * dg + db * db);
    mask[n] = Math.round((1 - smooth(inner, outer, dist)) * 255);
  }
}
function applyStrokes(w, h, strokes, mask) {
  const unit = Math.min(w, h);
  const cover = new Uint8Array(w * h);
  for (const stroke of strokes) {
    const radius = Math.max(0.75, stroke.size * unit / 2);
    const coreR = radius * stroke.hardness;
    const pts = stroke.points;
    let minX = w;
    let minY = h;
    let maxX = -1;
    let maxY = -1;
    const count = Math.floor(pts.length / 2);
    for (let s = 0; s < Math.max(1, count - 1); s++) {
      const ax = pts[s * 2] * w;
      const ay = pts[s * 2 + 1] * h;
      const bx = count > 1 ? pts[s * 2 + 2] * w : ax;
      const by = count > 1 ? pts[s * 2 + 3] * h : ay;
      const x0 = Math.max(0, Math.floor(Math.min(ax, bx) - radius - 1));
      const x1 = Math.min(w - 1, Math.ceil(Math.max(ax, bx) + radius + 1));
      const y0 = Math.max(0, Math.floor(Math.min(ay, by) - radius - 1));
      const y1 = Math.min(h - 1, Math.ceil(Math.max(ay, by) + radius + 1));
      const vx = bx - ax;
      const vy = by - ay;
      const len2 = vx * vx + vy * vy;
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          const wx = x + 0.5 - ax;
          const wy = y + 0.5 - ay;
          const t = len2 > 0 ? Math.max(0, Math.min(1, (wx * vx + wy * vy) / len2)) : 0;
          const dist = Math.hypot(wx - vx * t, wy - vy * t);
          if (dist >= radius) continue;
          const v = Math.round((1 - smooth(coreR, radius, dist)) * 255);
          const idx = y * w + x;
          if (v > cover[idx]) cover[idx] = v;
        }
      }
      minX = Math.min(minX, x0);
      minY = Math.min(minY, y0);
      maxX = Math.max(maxX, x1);
      maxY = Math.max(maxY, y1);
    }
    const target = stroke.mode === "erase" ? 255 : 0;
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const idx = y * w + x;
        const c = cover[idx];
        if (c) {
          mask[idx] = Math.round(mask[idx] + (target - mask[idx]) * c / 255);
          cover[idx] = 0;
        }
      }
    }
  }
}
function rotateFlip(src, rotate, flipH, flipV) {
  if (rotate === 0 && !flipH && !flipV) return src;
  const swap = rotate === 90 || rotate === 270;
  const W = swap ? src.height : src.width;
  const H = swap ? src.width : src.height;
  const out = createRaster(W, H);
  const s = src.data;
  const d = out.data;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const fx = flipH ? W - 1 - x : x;
      const fy = flipV ? H - 1 - y : y;
      let sx = fx;
      let sy = fy;
      if (rotate === 90) {
        sx = fy;
        sy = src.height - 1 - fx;
      } else if (rotate === 180) {
        sx = src.width - 1 - fx;
        sy = src.height - 1 - fy;
      } else if (rotate === 270) {
        sx = src.width - 1 - fy;
        sy = fx;
      }
      const si = (sy * src.width + sx) * 4;
      const di = (y * W + x) * 4;
      d[di] = s[si];
      d[di + 1] = s[si + 1];
      d[di + 2] = s[si + 2];
      d[di + 3] = s[si + 3];
    }
  }
  return out;
}
function cropRaster(src, crop) {
  const x0 = Math.max(0, Math.min(src.width - 1, Math.round(crop.x * src.width)));
  const y0 = Math.max(0, Math.min(src.height - 1, Math.round(crop.y * src.height)));
  const W = Math.max(1, Math.min(src.width - x0, Math.round(crop.width * src.width)));
  const H = Math.max(1, Math.min(src.height - y0, Math.round(crop.height * src.height)));
  const out = createRaster(W, H);
  for (let y = 0; y < H; y++) {
    const start = ((y + y0) * src.width + x0) * 4;
    out.data.set(src.data.subarray(start, start + W * 4), y * W * 4);
  }
  return out;
}
function buildToneLut(brightness, contrast) {
  const lut = new Uint8ClampedArray(256);
  const b = brightness / 100;
  const factor = contrast >= 0 ? 1 + contrast / 100 * 2 : 1 + contrast / 100;
  for (let i = 0; i < 256; i++) {
    let v = b >= 0 ? i + (255 - i) * b : i * (1 + b);
    v = (v - 128) * factor + 128;
    lut[i] = v;
  }
  return lut;
}
function colorMatrix(saturation, hue, grayscale) {
  const s = grayscale ? 0 : 1 + saturation / 100;
  if (s === 1 && hue === 0) return null;
  const lr = 0.2126;
  const lg = 0.7152;
  const lb = 0.0722;
  const a = hue * Math.PI / 180;
  const c = Math.cos(a);
  const n = Math.sin(a);
  const h = [
    lr + c * (1 - lr) - n * lr,
    lg - c * lg - n * lg,
    lb - c * lb + n * (1 - lb),
    lr - c * lr + n * 0.143,
    lg + c * (1 - lg) + n * 0.14,
    lb - c * lb - n * 0.283,
    lr - c * lr - n * (1 - lr),
    lg - c * lg + n * lg,
    lb + c * (1 - lb) + n * lb
  ];
  const sat = [
    lr * (1 - s) + s,
    lg * (1 - s),
    lb * (1 - s),
    lr * (1 - s),
    lg * (1 - s) + s,
    lb * (1 - s),
    lr * (1 - s),
    lg * (1 - s),
    lb * (1 - s) + s
  ];
  const m = [];
  for (let r = 0; r < 3; r++) {
    for (let col = 0; col < 3; col++) {
      m.push(sat[r * 3] * h[col] + sat[r * 3 + 1] * h[col + 3] + sat[r * 3 + 2] * h[col + 6]);
    }
  }
  return m;
}
function adjustColors(r, e) {
  const needsTone = e.brightness !== 0 || e.contrast !== 0;
  const matrix = colorMatrix(e.saturation, e.hue, e.grayscale);
  const t = e.temperature / 100;
  if (!needsTone && !matrix && t === 0 && !e.invert) return;
  const lut = needsTone ? buildToneLut(e.brightness, e.contrast) : null;
  const d = r.data;
  for (let i = 0; i < d.length; i += 4) {
    let R = d[i];
    let G = d[i + 1];
    let B = d[i + 2];
    if (t !== 0) {
      R += t * 40;
      G += t * 8;
      B -= t * 40;
    }
    if (matrix) {
      const r2 = matrix[0] * R + matrix[1] * G + matrix[2] * B;
      const g2 = matrix[3] * R + matrix[4] * G + matrix[5] * B;
      const b2 = matrix[6] * R + matrix[7] * G + matrix[8] * B;
      R = r2;
      G = g2;
      B = b2;
    }
    if (lut) {
      R = lut[Math.max(0, Math.min(255, Math.round(R)))];
      G = lut[Math.max(0, Math.min(255, Math.round(G)))];
      B = lut[Math.max(0, Math.min(255, Math.round(B)))];
    }
    if (e.invert) {
      R = 255 - R;
      G = 255 - G;
      B = 255 - B;
    }
    d[i] = R;
    d[i + 1] = G;
    d[i + 2] = B;
  }
}
function boxBlurred(src, radius) {
  const { width: w, height: h, data } = src;
  const cur = new Float32Array(w * h * 4);
  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3] / 255;
    cur[i] = data[i] * a;
    cur[i + 1] = data[i + 1] * a;
    cur[i + 2] = data[i + 2] * a;
    cur[i + 3] = data[i + 3];
  }
  const next = new Float32Array(w * h * 4);
  const r = Math.max(1, Math.round(radius));
  const win = r * 2 + 1;
  for (let pass = 0; pass < 3; pass++) {
    for (let y = 0; y < h; y++) {
      for (let c = 0; c < 4; c++) {
        let sum = 0;
        for (let k = -r; k <= r; k++)
          sum += cur[(y * w + Math.max(0, Math.min(w - 1, k))) * 4 + c];
        for (let x = 0; x < w; x++) {
          next[(y * w + x) * 4 + c] = sum / win;
          sum += cur[(y * w + Math.min(w - 1, x + r + 1)) * 4 + c] - cur[(y * w + Math.max(0, x - r)) * 4 + c];
        }
      }
    }
    for (let x = 0; x < w; x++) {
      for (let c = 0; c < 4; c++) {
        let sum = 0;
        for (let k = -r; k <= r; k++)
          sum += next[(Math.max(0, Math.min(h - 1, k)) * w + x) * 4 + c];
        for (let y = 0; y < h; y++) {
          cur[(y * w + x) * 4 + c] = sum / win;
          sum += next[(Math.min(h - 1, y + r + 1) * w + x) * 4 + c] - next[(Math.max(0, y - r) * w + x) * 4 + c];
        }
      }
    }
  }
  return cur;
}
function blurRaster(r, radius) {
  const b = boxBlurred(r, radius);
  const d = r.data;
  for (let i = 0; i < d.length; i += 4) {
    const a = b[i + 3];
    const k = a > 0 ? 255 / a : 0;
    d[i] = b[i] * k;
    d[i + 1] = b[i + 1] * k;
    d[i + 2] = b[i + 2] * k;
    d[i + 3] = a;
  }
}
function sharpenRaster(r, amount) {
  const b = boxBlurred(r, Math.max(1, Math.round(Math.min(r.width, r.height) / 500)));
  const d = r.data;
  const k = amount / 100 * 1.5;
  for (let i = 0; i < d.length; i += 4) {
    const a = b[i + 3];
    if (a <= 0) continue;
    const u = 255 / a;
    d[i] = d[i] + (d[i] - b[i] * u) * k;
    d[i + 1] = d[i + 1] + (d[i + 1] - b[i + 1] * u) * k;
    d[i + 2] = d[i + 2] + (d[i + 2] - b[i + 2] * u) * k;
  }
}
function applySourceStage(src, e) {
  let cur = { width: src.width, height: src.height, data: new Uint8ClampedArray(src.data) };
  if (e.colorKey || e.strokes.length) {
    const mask = new Uint8Array(cur.width * cur.height);
    if (e.colorKey) colorKeyMask(cur, e.colorKey, mask);
    if (e.strokes.length) applyStrokes(cur.width, cur.height, e.strokes, mask);
    for (let n = 0, i = 3; n < mask.length; n++, i += 4) {
      if (mask[n]) cur.data[i] = cur.data[i] * (255 - mask[n]) / 255;
    }
  }
  cur = rotateFlip(cur, e.rotate, e.flipH, e.flipV);
  if (e.crop) cur = cropRaster(cur, e.crop);
  return cur;
}
function applyFinishStage(stage, e, resolveColor2 = (c) => c) {
  const cur = {
    width: stage.width,
    height: stage.height,
    data: new Uint8ClampedArray(stage.data)
  };
  adjustColors(cur, e);
  const unit = Math.min(cur.width, cur.height);
  if (e.sharpen > 0) sharpenRaster(cur, e.sharpen);
  if (e.blur > 0) blurRaster(cur, e.blur / 100 * unit * 0.08);
  const { width: w, height: h, data: d } = cur;
  if (e.tint && e.tint.amount > 0) {
    const c = parseColor(resolveColor2(e.tint.color));
    const k = e.tint.amount / 100;
    for (let i = 0; i < d.length; i += 4) {
      const l = (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255;
      d[i] = d[i] + (c.r * l - d[i]) * k;
      d[i + 1] = d[i + 1] + (c.g * l - d[i + 1]) * k;
      d[i + 2] = d[i + 2] + (c.b * l - d[i + 2]) * k;
    }
  }
  if (e.vignette > 0 || e.radius > 0) {
    const amount = e.vignette / 100;
    const radius = e.radius / 100 * unit;
    const cx = w / 2;
    const cy = h / 2;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        if (amount > 0) {
          const dx = (x + 0.5 - cx) / cx;
          const dy = (y + 0.5 - cy) / cy;
          const f = 1 - amount * smooth(0.45, 1.35, Math.hypot(dx, dy));
          d[i] = d[i] * f;
          d[i + 1] = d[i + 1] * f;
          d[i + 2] = d[i + 2] * f;
        }
        if (radius > 0) {
          const qx = Math.abs(x + 0.5 - cx) - cx + radius;
          const qy = Math.abs(y + 0.5 - cy) - cy + radius;
          const sd = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - radius;
          if (sd > -0.5) d[i + 3] = d[i + 3] * Math.max(0, Math.min(1, 0.5 - sd));
        }
      }
    }
  }
  return cur;
}
function applyImageEdits(src, e, resolveColor2 = (c) => c) {
  return applyFinishStage(applySourceStage(src, e), e, resolveColor2);
}
function resizeRaster(src, width, height) {
  const W = Math.max(1, Math.round(width));
  const H = Math.max(1, Math.round(height));
  if (W === src.width && H === src.height)
    return { width: W, height: H, data: new Uint8ClampedArray(src.data) };
  const out = createRaster(W, H);
  const sx = src.width / W;
  const sy = src.height / H;
  const s = src.data;
  for (let y = 0; y < H; y++) {
    const y0 = y * sy;
    const y1 = Math.max(y0 + 1e-6, (y + 1) * sy);
    for (let x = 0; x < W; x++) {
      const x0 = x * sx;
      const x1 = Math.max(x0 + 1e-6, (x + 1) * sx);
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      let total = 0;
      const shrinking = sx > 1 || sy > 1;
      const sampleY0 = shrinking ? Math.floor(y0) : Math.max(0, Math.floor((y0 + y1) / 2 - 0.5));
      const sampleY1 = shrinking ? Math.min(src.height - 1, Math.ceil(y1) - 1) : Math.min(src.height - 1, sampleY0 + 1);
      const sampleX0 = shrinking ? Math.floor(x0) : Math.max(0, Math.floor((x0 + x1) / 2 - 0.5));
      const sampleX1 = shrinking ? Math.min(src.width - 1, Math.ceil(x1) - 1) : Math.min(src.width - 1, sampleX0 + 1);
      for (let py = sampleY0; py <= sampleY1; py++) {
        const wy = shrinking ? Math.min(py + 1, y1) - Math.max(py, y0) : 1 - Math.abs((y0 + y1) / 2 - (py + 0.5));
        for (let px = sampleX0; px <= sampleX1; px++) {
          const wx = shrinking ? Math.min(px + 1, x1) - Math.max(px, x0) : 1 - Math.abs((x0 + x1) / 2 - (px + 0.5));
          const w = Math.max(0, wx) * Math.max(0, wy);
          const i = (py * src.width + px) * 4;
          const al = s[i + 3];
          r += s[i] * al * w;
          g += s[i + 1] * al * w;
          b += s[i + 2] * al * w;
          a += al * w;
          total += w;
        }
      }
      const o = (y * W + x) * 4;
      if (a > 0) {
        out.data[o] = r / a;
        out.data[o + 1] = g / a;
        out.data[o + 2] = b / a;
        out.data[o + 3] = a / total;
      }
    }
  }
  return out;
}
function fitRaster(src, boxW, boxH, fit) {
  const W = Math.max(1, Math.round(boxW));
  const H = Math.max(1, Math.round(boxH));
  if (fit === "stretch") return resizeRaster(src, W, H);
  if (fit === "cover") {
    const s2 = Math.max(W / src.width, H / src.height);
    const scaled2 = resizeRaster(src, Math.ceil(src.width * s2), Math.ceil(src.height * s2));
    const out2 = createRaster(W, H);
    const ox2 = Math.floor((scaled2.width - W) / 2);
    const oy2 = Math.floor((scaled2.height - H) / 2);
    for (let y = 0; y < H; y++) {
      const start = ((y + oy2) * scaled2.width + ox2) * 4;
      out2.data.set(scaled2.data.subarray(start, start + W * 4), y * W * 4);
    }
    return out2;
  }
  const s = Math.min(W / src.width, H / src.height);
  const scaled = resizeRaster(
    src,
    Math.max(1, Math.round(src.width * s)),
    Math.max(1, Math.round(src.height * s))
  );
  const out = createRaster(W, H);
  const ox = Math.floor((W - scaled.width) / 2);
  const oy = Math.floor((H - scaled.height) / 2);
  for (let y = 0; y < scaled.height; y++) {
    out.data.set(
      scaled.data.subarray(y * scaled.width * 4, (y + 1) * scaled.width * 4),
      (y + oy) * W * 4 + ox * 4
    );
  }
  return out;
}
function frameRect(a, index) {
  const i = Math.max(0, Math.min(a.frames - 1, index));
  return {
    x: i % a.columns * a.frameWidth,
    y: Math.floor(i / a.columns) * a.frameHeight,
    w: a.frameWidth,
    h: a.frameHeight
  };
}
function frameRaster(sheet, a, index) {
  const r = frameRect(a, index);
  const out = createRaster(r.w, r.h);
  for (let y = 0; y < r.h; y++) {
    const start = ((y + r.y) * sheet.width + r.x) * 4;
    out.data.set(sheet.data.subarray(start, start + r.w * 4), y * r.w * 4);
  }
  return out;
}

// .cache/idv7lol/packages/theme-engine/src/bounds.ts
function flattenComponents(components, parents = [], ox = 0, oy = 0, depth = 0, out = []) {
  for (const c of components) {
    out.push({ component: c, parents, absX: ox + c.x, absY: oy + c.y, depth });
    if (c.type === "group")
      flattenComponents(c.props.children, [...parents, c.id], ox + c.x, oy + c.y, depth + 1, out);
  }
  return out;
}
function findComponent(components, id) {
  for (const c of components) {
    if (c.id === id) return c;
    if (c.type === "group") {
      const f = findComponent(c.props.children, id);
      if (f) return f;
    }
  }
  return void 0;
}
function componentCorners(c, absX, absY) {
  const { fx, fy } = anchorFraction(c.anchor);
  const px = absX + fx * c.width;
  const py = absY + fy * c.height;
  const a = c.rotation * DEG;
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  const local = [
    { x: -fx * c.width, y: -fy * c.height },
    { x: (1 - fx) * c.width, y: -fy * c.height },
    { x: (1 - fx) * c.width, y: (1 - fy) * c.height },
    { x: -fx * c.width, y: (1 - fy) * c.height }
  ];
  return local.map((p) => ({ x: px + p.x * cos - p.y * sin, y: py + p.x * sin + p.y * cos }));
}
function componentBounds(c, absX, absY) {
  const pts = componentCorners(c, absX, absY);
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of pts) {
    minX = Math.min(minX, p.x);
    minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x);
    maxY = Math.max(maxY, p.y);
  }
  return {
    x: minX,
    y: minY,
    width: Math.max(1e-6, maxX - minX),
    height: Math.max(1e-6, maxY - minY)
  };
}
function paintedBounds(c, absX, absY) {
  const box = componentBounds(c, absX, absY);
  if (c.rotation || c.type !== "arc" && c.type !== "gauge.arc") return box;
  const R = Math.min(c.width, c.height) / 2;
  let inner;
  let outer = R;
  if (c.type === "arc") {
    if (c.props.fill) return box;
    inner = R - c.props.stroke.width;
    outer = R + c.props.stroke.width / 2;
  } else {
    const p = c.props;
    if (p.needle.show || p.valueText.show) return box;
    let r = R;
    if (p.redline.show && p.redline.placement === "outer") r -= p.redline.width + 4;
    r -= Math.max(p.track.show ? p.track.width : 0, p.fill.show ? p.fill.width : 0);
    inner = r;
    if (p.ticks.major > 0) {
      const tickOuter = r - p.ticks.inset - 4;
      inner = Math.min(inner, tickOuter - p.ticks.majorLength);
      if (p.labels.show)
        inner = Math.min(
          inner,
          tickOuter - p.ticks.majorLength - p.labels.inset - p.labels.style.size
        );
    }
    inner = Math.max(0, inner);
    if (p.glow.show) outer += p.glow.blur;
  }
  const sweep = Math.max(-360, Math.min(360, c.props.sweepAngle));
  if (Math.abs(sweep) >= 360) return box;
  const cx = absX + c.width / 2;
  const cy = absY + c.height / 2;
  const a0 = Math.min(c.props.startAngle, c.props.startAngle + sweep);
  const a1 = Math.max(c.props.startAngle, c.props.startAngle + sweep);
  const angles = [a0, a1];
  for (let k = Math.ceil(a0 / 90) * 90; k <= a1; k += 90) angles.push(k);
  const pts = [];
  for (const a of angles) {
    const rad = a * DEG;
    for (const r of [inner, outer])
      pts.push({ x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) });
  }
  const minX = Math.max(box.x, Math.min(...pts.map((p) => p.x)));
  const minY = Math.max(box.y, Math.min(...pts.map((p) => p.y)));
  const maxX = Math.min(box.x + box.width, Math.max(...pts.map((p) => p.x)));
  const maxY = Math.min(box.y + box.height, Math.max(...pts.map((p) => p.y)));
  return {
    x: minX,
    y: minY,
    width: Math.max(1e-6, maxX - minX),
    height: Math.max(1e-6, maxY - minY)
  };
}
var NUMERAL_WIDTH = 0.56;
var NUMERAL_HEIGHT = 0.72;
function arcLabelOverlap(c, min, max) {
  const p = c.props;
  if (!p.labels.show || p.ticks.major <= 0) return null;
  let r = Math.min(c.width, c.height) / 2;
  if (p.redline.show && p.redline.placement === "outer") r -= p.redline.width + 4;
  r -= Math.max(p.track.show ? p.track.width : 0, p.fill.show ? p.fill.width : 0);
  const radius = r - p.ticks.inset - 4 - p.ticks.majorLength - p.labels.inset;
  if (radius <= 0) return null;
  const size = p.labels.style.size;
  const labels = [];
  for (let i = 0; i <= p.ticks.major; i += p.labels.every) {
    const n = i / p.ticks.major;
    const text = formatNumber((min + (max - min) * n) / p.labels.divisor, p.labels.format);
    const pt = polar(0, 0, radius, p.startAngle + p.sweepAngle * n);
    labels.push({ text, x: pt.x, y: pt.y, w: text.length * size * NUMERAL_WIDTH });
  }
  const closed = Math.abs(p.sweepAngle) >= 360;
  for (let i = 1; i < labels.length; i++) {
    const a = labels[i - 1];
    const b = labels[i];
    if (closed && i === labels.length - 1 && Math.hypot(a.x - b.x, a.y - b.y) < 1) continue;
    const apartX = Math.abs(a.x - b.x) < (a.w + b.w) / 2;
    const apartY = Math.abs(a.y - b.y) < size * NUMERAL_HEIGHT;
    if (apartX && apartY) return [a.text, b.text];
  }
  return null;
}
function pointInPolygon(pt, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const pi = poly[i];
    const pj = poly[j];
    const intersect = pi.y > pt.y !== pj.y > pt.y && pt.x < (pj.x - pi.x) * (pt.y - pi.y) / (pj.y - pi.y) + pi.x;
    if (intersect) inside = !inside;
  }
  return inside;
}
function segmentsIntersect(p1, p2, p3, p4) {
  const d = (p2.x - p1.x) * (p4.y - p3.y) - (p2.y - p1.y) * (p4.x - p3.x);
  if (d === 0) return false;
  const u = ((p3.x - p1.x) * (p4.y - p3.y) - (p3.y - p1.y) * (p4.x - p3.x)) / d;
  const v = ((p3.x - p1.x) * (p2.y - p1.y) - (p3.y - p1.y) * (p2.x - p1.x)) / d;
  return u > 0 && u < 1 && v > 0 && v < 1;
}
function overlapsZone(c, absX, absY, zone) {
  const painted = paintedBounds(c, absX, absY);
  const corners = c.rotation ? componentCorners(c, absX, absY) : [
    { x: painted.x, y: painted.y },
    { x: painted.x + painted.width, y: painted.y },
    { x: painted.x + painted.width, y: painted.y + painted.height },
    { x: painted.x, y: painted.y + painted.height }
  ];
  const poly = zone.polygon ?? [
    { x: zone.x, y: zone.y },
    { x: zone.x + zone.width, y: zone.y },
    { x: zone.x + zone.width, y: zone.y + zone.height },
    { x: zone.x, y: zone.y + zone.height }
  ];
  if (corners.some((p) => pointInPolygon(p, poly))) return true;
  if (poly.some((p) => pointInPolygon(p, corners))) return true;
  for (let i = 0; i < corners.length; i++) {
    const a = corners[i];
    const b = corners[(i + 1) % corners.length];
    for (let j = 0; j < poly.length; j++) {
      if (segmentsIntersect(a, b, poly[j], poly[(j + 1) % poly.length])) return true;
    }
  }
  return false;
}
var zoneShape = (z2) => JSON.stringify([z2.kind, z2.x, z2.y, z2.width, z2.height, z2.polygon ?? null]);
function effectiveZones(theme) {
  const out = [];
  const seen = /* @__PURE__ */ new Set();
  const add = (z2) => {
    const key = zoneShape(z2);
    if (seen.has(key)) return;
    seen.add(key);
    out.push(z2);
  };
  for (const z2 of getDisplayProfile(theme.target.display)?.reservedZones ?? []) add(z2);
  for (const z2 of theme.layout.reservedZones) add(z2);
  return out;
}
function reservedZoneOverlaps(theme) {
  const out = [];
  const zones = effectiveZones(theme);
  for (const f of flattenComponents(theme.components)) {
    if (f.component.type === "group") continue;
    for (const zone of zones) {
      if (overlapsZone(f.component, f.absX, f.absY, zone))
        out.push({ componentId: f.component.id, zone });
    }
  }
  return out;
}
function outOfBounds(theme) {
  const out = [];
  const layout = { x: 0, y: 0, width: theme.layout.width, height: theme.layout.height };
  for (const f of flattenComponents(theme.components)) {
    const b = paintedBounds(f.component, f.absX, f.absY);
    if (b.x < layout.x - 0.5 || b.y < layout.y - 0.5 || b.x + b.width > layout.width + 0.5 || b.y + b.height > layout.height + 0.5) {
      out.push(f.component.id);
    }
  }
  return out;
}

// .cache/idv7lol/packages/theme-engine/src/cost.ts
var RENDERER_LIMITS = {
  /** Effect layers one client (app) may hold. */
  layersPerApp: 64,
  /** Layers across all clients; other apps may be using some. */
  layersTotal: 96,
  /** Comfortable budget idv7lol aims for, leaving room for other apps. */
  layersRecommended: 48,
  uniformsPerLayer: 32,
  floatsPerLayer: 4096,
  glyphsPerTextLayer: 32,
  /** CPU pixel memory of the service, shared by all images and atlases of all apps. */
  pixelMemoryBytes: 16 * 1024 * 1024,
  assetsPerClient: 16,
  /** Largest image layer the renderer accepts. */
  imageMaxWidth: 1920,
  imageMaxHeight: 720
};

// .cache/idv7lol/packages/theme-compiler/src/pieces.ts
var GLYPH_LAYER_SCALE = 1 / 0.92;
var GLYPH_BASELINE = 0.79;
var MAX_GLYPHS = 32;
var ICON_IDS = {
  "turn-left": 0,
  "turn-right": 1,
  "high-beam": 2,
  "low-beam": 3,
  "fog-rear": 4,
  "parking-brake": 5,
  cruise: 6,
  battery: 7,
  fuel: 8,
  engine: 9,
  oil: 10,
  coolant: 11,
  snowflake: 12
};
function effective(ctx, c) {
  const inh = ctx.inherited.get(c.id);
  const when = [...inh?.when ?? [], ...c.visibleWhen ? [c.visibleWhen] : []];
  return {
    opacity: c.opacity * (inh?.opacity ?? 1),
    ...when.length === 1 ? { visibleWhen: when[0] } : when.length ? { visibleWhen: { all: when } } : {}
  };
}
var TRANSPARENT = "transparent";
function warn(ctx, code, message, componentId, hint) {
  ctx.findings.push({ severity: "warning", code, message, componentId, hint });
}
function info(ctx, code, message, componentId) {
  ctx.findings.push({ severity: "info", code, message, componentId });
}
function compileBinding(b) {
  const def = getSignal(b.signal);
  const unit = b.unit ?? def?.unit ?? "none";
  const conv = (v) => {
    let out = v;
    if (def && b.unit && b.unit !== def.unit) {
      try {
        out = convert(out, def.unit, b.unit);
      } catch {
      }
    }
    return out * b.scale + b.offset;
  };
  const dmin = def ? conv(def.min) : 0;
  const dmax = def ? conv(def.max) : 1;
  return {
    ...b,
    rangeMin: b.min ?? Math.min(dmin, dmax),
    rangeMax: b.max ?? Math.max(dmin, dmax),
    kind: def?.kind ?? "number",
    catalogUnit: def?.unit ?? "none",
    unitSymbol: unitSymbol(unit)
  };
}
function normZones(zones, cb) {
  return zones.map((z2) => ({
    ...z2,
    from: normalize(z2.from, cb.rangeMin, cb.rangeMax),
    to: normalize(z2.to, cb.rangeMin, cb.rangeMax)
  }));
}
function fillUniforms(ctx, fill, componentId, name = "u_fill") {
  if (!fill)
    return {
      colors: { [name]: TRANSPARENT, [`${name}2`]: TRANSPARENT },
      statics: { u_grad: [0, 0, 0, 0] }
    };
  if (typeof fill === "string")
    return {
      colors: { [name]: fill, [`${name}2`]: TRANSPARENT },
      statics: { u_grad: [0, 0, 0, 0] }
    };
  const g = fill;
  if (g.stops.length > 2)
    warn(
      ctx,
      "fill.gradient-stops",
      `Gradients on the car use only the first and last stop (${g.stops.length} given).`,
      componentId
    );
  if (g.type !== "linear")
    warn(
      ctx,
      "fill.gradient-type",
      `${g.type} gradients are drawn as linear gradients on the car.`,
      componentId
    );
  const a = g.stops[0].color;
  const b = g.stops[g.stops.length - 1].color;
  return { colors: { [name]: a, [`${name}2`]: b }, statics: { u_grad: [g.angle, 1, 0, 0] } };
}
function animationsOf(ctx, c) {
  const out = [];
  for (const ref of c.animations) {
    const clip = ctx.theme.animations[ref.clip];
    if (!clip) continue;
    out.push({
      clip: ref.clip,
      duration: clip.duration,
      loop: clip.loop,
      direction: clip.direction,
      easing: clip.easing,
      trigger: ref.trigger,
      delay: ref.delay,
      tracks: clip.tracks.map((t) => ({
        property: t.property,
        keyframes: t.keyframes.map((k) => ({ t: k.t, value: k.value, easing: k.easing }))
      }))
    });
  }
  return out;
}
function addTexture(ctx, piece, asset, w, h, mask, sampler) {
  const tw = Math.max(2, Math.min(1024, Math.round(w)));
  const th = Math.max(2, Math.min(1024, Math.round(h)));
  const file2 = `images/${piece.key.replace(/[^A-Za-z0-9_.-]/g, "_")}.${mask ? "r8" : "rgba"}`;
  piece.texture = { file: file2, format: mask ? "r8" : "rgba8", w: tw, h: th, sampler };
  ctx.textureRefs.push({ file: file2, asset, w: tw, h: th, mask });
}
function basePiece(ctx, f, key, shader, rect) {
  const c = f.component;
  const { fx, fy } = anchorFraction(c.anchor);
  const piece = {
    key,
    componentId: c.id,
    shader,
    x: Math.round(rect.x),
    y: Math.round(rect.y),
    w: Math.max(1, Math.round(rect.w)),
    h: Math.max(1, Math.round(rect.h)),
    z: ctx.z++,
    rotation: c.rotation,
    opacity: effective(ctx, c).opacity,
    usesFont: false,
    usesTime: false,
    statics: {},
    colors: {},
    dynamics: [],
    animations: animationsOf(ctx, c)
  };
  const when = effective(ctx, c).visibleWhen;
  if (when) piece.visibleWhen = when;
  if (c.rotation !== 0) {
    piece.statics["_pivot"] = [f.absX + fx * c.width - rect.x, f.absY + fy * c.height - rect.y];
  }
  return piece;
}
function textLayerGeometry(box, style, lineIndex = 0, lineCount = 1, lineHeight = 1.2) {
  const H = style.size * GLYPH_LAYER_SCALE;
  const lh = style.size * lineHeight;
  const total = lh * lineCount;
  let top;
  switch (style.baseline) {
    case "top":
      top = box.y;
      break;
    case "bottom":
      top = box.y + box.h - total;
      break;
    case "middle":
      top = box.y + (box.h - total) / 2;
      break;
    default: {
      const baseline = box.y + box.h / 2 + style.size * 0.35;
      top = baseline - GLYPH_BASELINE * H + (H - lh) / 2 - (lineCount - 1) * lh * 0.5;
      break;
    }
  }
  const lineTop = top + lineIndex * lh + (lh - H) / 2;
  const align = style.align === "left" ? 0 : style.align === "right" ? 1 : 0.5;
  return { x: box.x, y: lineTop, w: box.w, h: H, align, tracking: style.letterSpacing / H };
}
function textPiece(ctx, f, key, box, style, dyn, opts = {}) {
  const g = textLayerGeometry(box, style, opts.line ?? 0, opts.lines ?? 1, opts.lineHeight ?? 1.2);
  const piece = basePiece(ctx, f, key, "text", g);
  piece.usesFont = true;
  piece.colors["u_color"] = opts.color ?? style.color;
  piece.colors["u_color2"] = opts.color2 ?? style.color;
  piece.statics["u_scale2"] = [opts.scale2 ?? 1];
  piece.statics["u_glow"] = [0, 0, 0, 0];
  if (opts.glow) piece.colors["u_glow"] = opts.glow;
  piece.dynamics.push(dyn);
  return piece;
}
var staticText = (template, style, align, tracking, secondary) => ({
  kind: "text",
  template,
  format: "0",
  align,
  tracking,
  uppercase: style.uppercase,
  ...secondary ? { secondary } : {}
});
function buildShape(ctx, f) {
  const c = f.component;
  const abs = { x: f.absX, y: f.absY, w: c.width, h: c.height };
  if (c.type === "rect" || c.type === "ellipse") {
    const p = c.props;
    const piece = basePiece(ctx, f, c.id, "flat", abs);
    const fu = fillUniforms(ctx, p.fill, c.id);
    Object.assign(piece.colors, fu.colors);
    Object.assign(piece.statics, fu.statics);
    piece.colors["u_stroke"] = p.stroke?.color ?? TRANSPARENT;
    piece.statics["u_shape"] = [
      c.type === "rect" ? 0 : 1,
      c.type === "rect" ? c.props.radius : 0,
      p.stroke?.width ?? 0,
      0
    ];
    if ("shadow" in p && p.shadow)
      info(ctx, "shape.shadow", "Drop shadows are not drawn on the car.", c.id);
    ctx.pieces.push(piece);
  } else if (c.type === "line") {
    const p = c.props;
    const grow = p.stroke.width;
    const piece = basePiece(ctx, f, c.id, "flat", {
      x: abs.x - grow,
      y: abs.y - grow,
      w: abs.w + grow * 2,
      h: abs.h + grow * 2
    });
    const shape = { horizontal: 2, vertical: 3, diagonal: 4, "diagonal-flip": 5 }[p.direction];
    piece.colors["u_fill"] = TRANSPARENT;
    piece.colors["u_fill2"] = TRANSPARENT;
    piece.colors["u_stroke"] = p.stroke.color;
    piece.statics["u_grad"] = [0, 0, 0, 0];
    piece.statics["u_shape"] = [shape, 0, p.stroke.width, 0];
    if (p.stroke.dash) info(ctx, "line.dash", "Dashed lines are drawn solid on the car.", c.id);
    ctx.pieces.push(piece);
  } else if (c.type === "arc") {
    const p = c.props;
    const piece = basePiece(ctx, f, c.id, "arc-band", abs);
    const R = Math.min(abs.w, abs.h) / 2;
    piece.statics["u_arc"] = [p.startAngle, p.sweepAngle, 0, 0];
    piece.statics["u_geo"] = [R, p.stroke.width, 0, R - p.stroke.width / 2];
    piece.statics["u_value"] = [0];
    piece.statics["u_red"] = [2, 0, 0, 0];
    piece.statics["u_seg"] = [0, 1, 0, 0];
    piece.statics["u_zone"] = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    piece.statics["u_glow"] = [0, 0, 0, 0];
    piece.colors["u_track"] = p.stroke.color;
    piece.colors["u_fill"] = TRANSPARENT;
    piece.colors["u_fill2"] = TRANSPARENT;
    piece.colors["u_redc"] = TRANSPARENT;
    piece.colors["u_glowc"] = TRANSPARENT;
    piece.colors["u_zonec"] = TRANSPARENT;
    if (abs.w !== abs.h)
      warn(
        ctx,
        "arc.ellipse",
        "Elliptical arcs are drawn as circles on the car; make the box square.",
        c.id
      );
    if (p.fill)
      warn(ctx, "arc.fill", "Pie fills of decorative arcs are not drawn on the car.", c.id);
    ctx.pieces.push(piece);
  }
}
function buildText(ctx, f) {
  const c = f.component;
  if (c.type !== "text") return;
  const p = c.props;
  const abs = { x: f.absX, y: f.absY, w: c.width, h: c.height };
  const style = p.style;
  const align = style.align === "left" ? 0 : style.align === "right" ? 1 : 0.5;
  const g = textLayerGeometry(abs, style);
  const dyn = {
    kind: "text",
    template: p.text,
    format: p.format,
    align,
    tracking: g.tracking,
    uppercase: style.uppercase,
    ...c.binding ? { binding: compileBinding(c.binding) } : {}
  };
  if (p.wrap && !c.binding) {
    const lines = wrapStatic(p.text, Math.max(1, Math.floor(abs.w / (style.size * 0.5))));
    lines.forEach((line, i) => {
      ctx.pieces.push(
        textPiece(ctx, f, `${c.id}:l${i}`, abs, style, staticText(line, style, align, g.tracking), {
          line: i,
          lines: lines.length,
          lineHeight: p.lineHeight
        })
      );
    });
    return;
  }
  if (p.text.length > MAX_GLYPHS)
    warn(
      ctx,
      "text.too-long",
      `Text layers show at most ${MAX_GLYPHS} glyphs; "${p.text.slice(0, 20)}\u2026" is longer.`,
      c.id,
      "Shorten the text or enable wrapping."
    );
  ctx.pieces.push(textPiece(ctx, f, c.id, abs, style, dyn));
}
function wrapStatic(text, maxChars) {
  const out = [];
  for (const para of text.split("\n")) {
    let line = "";
    for (const word of para.split(/\s+/).filter(Boolean)) {
      const cand = line ? `${line} ${word}` : word;
      if (line && cand.length > Math.min(maxChars, MAX_GLYPHS)) {
        out.push(line);
        line = word;
      } else line = cand;
    }
    out.push(line);
  }
  return out;
}
var MAX_ATLAS_PIXELS = 2048 * 1024;
var MAX_ATLAS_SIDE = 2048;
function atlasLayout(frames, w, h) {
  let s = Math.min(1, Math.sqrt(MAX_ATLAS_PIXELS / (frames * w * h)));
  for (; ; ) {
    const cellW = Math.max(4, Math.floor(w * s / 4) * 4);
    const cellH = Math.max(4, Math.floor(h * s / 4) * 4);
    const columns = Math.max(
      1,
      Math.min(
        frames,
        Math.floor(MAX_ATLAS_SIDE / cellW),
        Math.ceil(Math.sqrt(frames * cellH / cellW))
      )
    );
    const rows = Math.ceil(frames / columns);
    if (rows * cellH <= MAX_ATLAS_SIDE && columns * cellW * rows * cellH <= MAX_ATLAS_PIXELS)
      return { columns, rows, cellW, cellH };
    s *= 0.95;
  }
}
function buildImage(ctx, f) {
  const c = f.component;
  if (c.type !== "image") return;
  const asset = ctx.theme.assets[c.props.asset];
  if (!asset) return;
  const key = `${c.id}:img`;
  ctx.assetRefs.push({ componentId: c.id, asset: c.props.asset, key });
  if (c.props.edits.tint?.color.startsWith("$")) {
    info(
      ctx,
      "image.tint-palette",
      "The image tint is baked with the default palette; it does not change with the palette on the car.",
      c.id
    );
  }
  const { fx, fy } = anchorFraction(c.anchor);
  ctx.images.push({
    key,
    componentId: c.id,
    x: Math.round(f.absX),
    y: Math.round(f.absY),
    w: Math.round(c.width),
    h: Math.round(c.height),
    z: ctx.z++,
    // The renderer limits image layers; a larger box is drawn scaled up.
    iw: Math.max(1, Math.min(RENDERER_LIMITS.imageMaxWidth, Math.round(c.width))),
    ih: Math.max(1, Math.min(RENDERER_LIMITS.imageMaxHeight, Math.round(c.height))),
    file: `images/${c.id}.rgba`,
    ...effective(ctx, c),
    rotation: c.rotation,
    pivotX: fx * c.width,
    pivotY: fy * c.height
  });
  if (asset.animation) {
    const a = asset.animation;
    const entry = ctx.images[ctx.images.length - 1];
    const boxW = Math.min(RENDERER_LIMITS.imageMaxWidth, Math.round(c.width));
    const boxH = Math.min(RENDERER_LIMITS.imageMaxHeight, Math.round(c.height));
    const grid = atlasLayout(a.frames, boxW, boxH);
    entry.iw = grid.columns * grid.cellW;
    entry.ih = grid.rows * grid.cellH;
    entry.format = "etc2rgba";
    entry.file = `images/${c.id}.etc2`;
    entry.sprite = {
      ...grid,
      frames: a.frames,
      durations: a.durations.map((d) => Math.max(20, Math.round(d / c.props.speed)))
    };
    const sf = c.props.speedFrom;
    if (sf)
      entry.speedFrom = {
        signal: sf.signal,
        from: sf.from,
        to: sf.to,
        slow: c.props.speed,
        fast: sf.fastSpeed
      };
    if (grid.cellW < boxW * 0.6) {
      warn(
        ctx,
        "image.atlas-scaled",
        `This animation is shown at ${grid.cellW}\xD7${grid.cellH} per frame on the car and scaled up: ${a.frames} frames must fit one texture.`,
        c.id,
        "Make it smaller on the layout or use fewer frames for a sharper result."
      );
    }
  }
}
function zoneStatics(zones, cb) {
  const statics = [];
  const colors = [];
  const nz = cb ? normZones(zones, cb) : [];
  for (let i = 0; i < 4; i++) {
    const z2 = nz[i];
    statics.push(z2 ? z2.from : 0, z2 ? z2.to : 0, z2 ? 1 : 0, 0);
    colors.push(z2 ? z2.color : TRANSPARENT);
  }
  return { statics, colors };
}
function buildArcGauge(ctx, f, c) {
  const p = c.props;
  const abs = { x: f.absX, y: f.absY, w: c.width, h: c.height };
  const cb = c.binding ? compileBinding(c.binding) : void 0;
  const R = Math.min(abs.w, abs.h) / 2;
  const cx = abs.x + abs.w / 2;
  const cy = abs.y + abs.h / 2;
  const square = { x: cx - R, y: cy - R, w: R * 2, h: R * 2 };
  if (abs.w !== abs.h)
    info(
      ctx,
      "gauge.square",
      "Arc gauges are drawn in the largest centred square of their box.",
      c.id
    );
  if (p.fill.zones.length > 4)
    warn(ctx, "gauge.zones", "Only the first 4 colour zones are drawn on the car.", c.id);
  let outer = R;
  const redFrom = cb && p.redline.show ? normalize(p.redline.from, cb.rangeMin, cb.rangeMax) : 2;
  if (p.redline.show && p.redline.placement === "outer") outer -= p.redline.width + 4;
  const trackWidth = p.track.show ? p.track.width : 0;
  const fillWidth = p.fill.show ? p.fill.width : 0;
  const bandWidth = Math.max(trackWidth, fillWidth);
  const bandR = outer - bandWidth / 2;
  const band = basePiece(ctx, f, `${c.id}:band`, "arc-band", square);
  band.statics["u_arc"] = [p.startAngle, p.sweepAngle, p.track.cap === "round" ? 1 : 0, 0];
  band.statics["u_geo"] = [R, trackWidth, fillWidth, bandR];
  band.statics["u_value"] = [0];
  band.statics["u_red"] = [
    redFrom,
    p.redline.width,
    p.redline.placement === "outer" ? 0 : 1,
    p.redline.show ? 1 : 0
  ];
  band.statics["u_seg"] = [
    p.fill.mode === "segments" ? 1 : 0,
    p.fill.segments,
    p.fill.segmentGap,
    p.fill.cap === "round" ? 1 : 0
  ];
  band.statics["u_glow"] = [p.glow.show ? 1 : 0, p.glow.blur, 0, 0];
  const zs = zoneStatics(p.fill.zones, cb);
  band.statics["u_zone"] = zs.statics;
  band.colors["u_track"] = p.track.show ? p.track.color : TRANSPARENT;
  const fu = fillUniforms(ctx, p.fill.show ? p.fill.color : void 0, c.id);
  band.colors["u_fill"] = fu.colors["u_fill"];
  band.colors["u_fill2"] = fu.colors["u_fill2"];
  band.colors["u_redc"] = p.redline.color;
  band.colors["u_glowc"] = p.glow.color;
  band.colors["u_zonec"] = zs.colors;
  band.colorArrays = {
    u_zonec: zs.colors
  };
  delete band.colors["u_zonec"];
  if (cb) band.dynamics.push({ kind: "norm", uniform: "u_value", binding: cb });
  if (p.fill.cap === "round")
    info(ctx, "gauge.cap", "Round arc caps are drawn square on the car.", c.id);
  ctx.pieces.push(band);
  const tickOuter = outer - bandWidth - p.ticks.inset - 4;
  if (p.ticks.major > 0 && (p.ticks.majorLength > 0 || p.ticks.minorLength > 0) || p.labels.show && p.ticks.major > 0) {
    const t = basePiece(ctx, f, `${c.id}:ticks`, "arc-ticks", square);
    t.usesFont = true;
    t.statics["u_arc"] = [p.startAngle, p.sweepAngle, 0, 0];
    t.statics["u_ticks"] = [p.ticks.major, p.ticks.minor, p.ticks.majorLength, p.ticks.minorLength];
    t.statics["u_tickw"] = [
      p.ticks.majorWidth,
      p.ticks.minorWidth,
      tickOuter,
      p.ticks.redlineColor ? redFrom : 2
    ];
    const labelR = tickOuter - p.ticks.majorLength - p.labels.inset;
    const glyphH = p.labels.style.size * GLYPH_LAYER_SCALE;
    t.statics["u_labels"] = [p.labels.show ? 1 : 0, p.labels.every, labelR, glyphH];
    t.statics["u_range"] = [cb?.rangeMin ?? 0, cb?.rangeMax ?? 100, p.labels.divisor, 0];
    t.colors["u_tickc"] = p.ticks.color;
    t.colors["u_minorc"] = p.ticks.minorColor ?? p.ticks.color;
    t.colors["u_redc"] = p.ticks.redlineColor ?? p.ticks.color;
    t.colors["u_labelc"] = p.labels.style.color;
    if (p.labels.show && /\.0/.test(p.labels.format))
      warn(
        ctx,
        "gauge.label-decimals",
        "Gauge numerals are drawn as integers on the car.",
        c.id,
        "Use a divisor (e.g. 1000 for rpm) instead of decimals."
      );
    ctx.pieces.push(t);
  }
  if (p.valueText.show && cb) {
    const vs = { ...p.valueText.style, align: "center", baseline: "middle" };
    const box = {
      x: cx - R + p.valueText.offsetX,
      y: cy - vs.size / 2 + p.valueText.offsetY,
      w: R * 2,
      h: vs.size
    };
    ctx.pieces.push(
      textPiece(ctx, f, `${c.id}:value`, box, vs, {
        kind: "text",
        binding: cb,
        template: "{value}",
        format: p.valueText.format,
        align: 0.5,
        tracking: 0,
        uppercase: false
      })
    );
    if (p.valueText.showUnit) {
      const us = {
        ...p.valueText.unitStyle,
        align: "center",
        baseline: "middle"
      };
      const ubox = {
        x: cx - R + p.valueText.offsetX,
        y: cy + vs.size * 0.75 - us.size / 2 + p.valueText.offsetY,
        w: R * 2,
        h: us.size
      };
      const unit = unitSymbol(p.valueText.unit ?? cb.unit ?? getSignal(cb.signal)?.unit ?? "none");
      ctx.pieces.push(textPiece(ctx, f, `${c.id}:unit`, ubox, us, staticText(unit, us, 0.5, 0)));
    }
  }
  const pic = p.needle.image ? ctx.theme.assets[p.needle.image] : void 0;
  if (p.needle.show && cb && p.needle.image && !pic)
    warn(ctx, "needle.image", "The needle picture is missing; the drawn needle is used.", c.id);
  if (p.needle.show && cb && pic && p.needle.image) {
    const len = p.needle.length * R;
    const tail = p.needle.tail * R;
    const ratio = pic.width && pic.height ? pic.height / pic.width : 0.12;
    const half = Math.max(1, (len + tail) * ratio / 2);
    const n = basePiece(ctx, f, `${c.id}:needle`, "needle-image", square);
    n.statics["u_angle"] = [p.startAngle];
    n.statics["u_nrect"] = [tail, len, half, 0];
    n.statics["u_cap"] = [p.needle.cap.radius, p.needle.cap.show ? 1 : 0, 0, 0];
    n.colors["u_capc"] = p.needle.cap.color;
    addTexture(ctx, n, p.needle.image, len + tail, half * 2, false, "u_tex");
    n.dynamics.push({
      kind: "angle",
      uniform: "u_angle",
      binding: cb,
      from: p.startAngle,
      sweep: p.sweepAngle
    });
    ctx.pieces.push(n);
  } else if (p.needle.show && cb) {
    const n = basePiece(ctx, f, `${c.id}:needle`, "needle", square);
    n.statics["u_angle"] = [p.startAngle];
    n.statics["u_needle"] = [
      p.needle.length * R,
      p.needle.tail * R,
      p.needle.width,
      { tapered: 0, bar: 1, arrow: 2 }[p.needle.shape]
    ];
    n.statics["u_cap"] = [p.needle.cap.radius, p.needle.cap.show ? 1 : 0, 0, 0];
    n.statics["u_shadow"] = [p.needle.shadow ? 1 : 0, p.needle.shadow?.blur ?? 0, 0, 0];
    n.colors["u_color"] = p.needle.color;
    n.colors["u_capc"] = p.needle.cap.color;
    n.dynamics.push({
      kind: "angle",
      uniform: "u_angle",
      binding: cb,
      from: p.startAngle,
      sweep: p.sweepAngle
    });
    ctx.pieces.push(n);
  }
}
function buildBarGauge(ctx, f, c) {
  const p = c.props;
  const abs = { x: f.absX, y: f.absY, w: c.width, h: c.height };
  const cb = c.binding ? compileBinding(c.binding) : void 0;
  const horiz = p.orientation === "horizontal";
  const bar = basePiece(ctx, f, `${c.id}:bar`, "bar", abs);
  bar.statics["u_geo"] = [
    horiz ? 0 : 1,
    p.direction === "forward" ? 0 : 1,
    p.track.radius,
    p.fill.radius
  ];
  bar.statics["u_value"] = [0];
  bar.statics["u_seg"] = [
    p.fill.mode === "segments" ? 1 : 0,
    p.fill.segments,
    p.fill.segmentGap,
    0
  ];
  const zs = zoneStatics(p.fill.zones, cb);
  bar.statics["u_zone"] = zs.statics;
  bar.colorArrays = { u_zonec: zs.colors };
  bar.statics["u_marker"] = [
    p.marker.show ? 1 : 0,
    cb ? normalize(p.marker.value, cb.rangeMin, cb.rangeMax) : 0,
    p.marker.width,
    0
  ];
  bar.statics["u_strokew"] = [p.track.stroke?.width ?? 0, 0, 0, 0];
  bar.statics["u_glow"] = [p.glow.show ? 1 : 0, p.glow.blur, 0, 0];
  bar.colors["u_track"] = p.track.show ? p.track.color : TRANSPARENT;
  const fu = fillUniforms(ctx, p.fill.color, c.id);
  bar.colors["u_fill"] = fu.colors["u_fill"];
  bar.colors["u_fill2"] = fu.colors["u_fill2"];
  bar.colors["u_markerc"] = p.marker.color;
  bar.colors["u_stroke"] = p.track.stroke?.color ?? TRANSPARENT;
  bar.colors["u_glowc"] = p.glow.color;
  if (cb) bar.dynamics.push({ kind: "norm", uniform: "u_value", binding: cb });
  ctx.pieces.push(bar);
  if (p.ticks.show || p.labels.show) {
    const glyphH = p.labels.style.size * GLYPH_LAYER_SCALE;
    const margin = (p.ticks.show ? p.ticks.length : 0) + (p.labels.show ? p.labels.offset + glyphH : 0) + 4;
    const rect = horiz ? { x: abs.x - glyphH, y: abs.y - margin, w: abs.w + glyphH * 2, h: abs.h + margin * 2 } : { x: abs.x - margin, y: abs.y - glyphH, w: abs.w + margin * 2, h: abs.h + glyphH * 2 };
    const t = basePiece(ctx, f, `${c.id}:ticks`, "bar-ticks", rect);
    t.usesFont = true;
    const barOffset = horiz ? abs.y - rect.y : abs.x - rect.x;
    const barCross = horiz ? abs.h : abs.w;
    const barStart = horiz ? abs.x - rect.x : rect.y + rect.h - (abs.y + abs.h);
    t.statics["u_geo"] = [horiz ? 0 : 1, p.direction === "forward" ? 0 : 1, barOffset, barCross];
    t.statics["u_bar"] = [barStart, horiz ? abs.w : abs.h, 0, 0];
    t.statics["u_ticks"] = [p.ticks.show ? 1 : 0, p.ticks.count, p.ticks.length, p.ticks.width];
    t.statics["u_side"] = [
      p.ticks.side === "before" || p.ticks.side === "both" ? 1 : 0,
      p.ticks.side === "after" || p.ticks.side === "both" ? 1 : 0,
      0,
      0
    ];
    t.statics["u_labels"] = [
      p.labels.show ? 1 : 0,
      p.ticks.show ? p.ticks.count : 2,
      glyphH,
      p.labels.offset
    ];
    t.statics["u_range"] = [cb?.rangeMin ?? 0, cb?.rangeMax ?? 100, p.labels.divisor, 0];
    t.colors["u_tickc"] = p.ticks.color;
    t.colors["u_labelc"] = p.labels.style.color;
    ctx.pieces.push(t);
  }
}
function buildDigital(ctx, f) {
  const c = f.component;
  if (c.type !== "value.digital") return;
  const p = c.props;
  const abs = { x: f.absX, y: f.absY, w: c.width, h: c.height };
  const cb = c.binding ? compileBinding(c.binding) : void 0;
  if (p.background) {
    const bg = basePiece(ctx, f, `${c.id}:bg`, "panel", abs);
    const fu = fillUniforms(ctx, p.background, c.id);
    Object.assign(bg.colors, fu.colors);
    Object.assign(bg.statics, fu.statics);
    bg.colors["u_stroke"] = p.stroke?.color ?? TRANSPARENT;
    bg.statics["u_shape"] = [p.radius, p.stroke?.width ?? 0, 0, 0];
    bg.statics["u_div"] = [0, 0, 0, 0];
    bg.colors["u_divc"] = TRANSPARENT;
    ctx.pieces.push(bg);
  }
  const pad = p.padding;
  const inner = { x: abs.x + pad, y: abs.y + pad, w: abs.w - pad * 2, h: abs.h - pad * 2 };
  const unit = cb && p.showUnit ? unitSymbol(p.unit ?? cb.unit ?? getSignal(cb.signal)?.unit ?? "none") : "";
  const vs = { ...p.valueStyle, baseline: "middle" };
  const us = { ...p.unitStyle, baseline: "middle" };
  const ls = { ...p.labelStyle, baseline: "middle" };
  const hasLabel = p.label !== "";
  const valueDyn = (secondary, align = 0.5) => ({
    kind: "text",
    ...cb ? { binding: cb } : {},
    template: "{value}",
    format: p.format,
    align,
    tracking: 0,
    uppercase: false,
    ...secondary ? { secondary } : {},
    ...p.zones.length ? { zones: p.zones } : {}
  });
  const alignOf = (s) => s.align === "left" ? 0 : s.align === "right" ? 1 : 0.5;
  if (p.layout === "inline") {
    const labelH = hasLabel ? ls.size * 1.4 : 0;
    const row = { x: inner.x, y: inner.y + labelH, w: inner.w, h: inner.h - labelH };
    if (hasLabel)
      ctx.pieces.push(
        textPiece(
          ctx,
          f,
          `${c.id}:label`,
          { ...inner, h: labelH },
          ls,
          staticText(p.label, ls, alignOf(ls), 0)
        )
      );
    ctx.pieces.push(
      textPiece(
        ctx,
        f,
        `${c.id}:value`,
        row,
        vs,
        valueDyn(unit ? { text: unit, scale: us.size / vs.size } : void 0, alignOf(vs)),
        { color2: us.color, scale2: us.size / vs.size }
      )
    );
  } else if (p.layout === "label-left") {
    if (hasLabel)
      ctx.pieces.push(
        textPiece(
          ctx,
          f,
          `${c.id}:label`,
          inner,
          { ...ls, align: "left" },
          staticText(p.label, ls, 0, 0)
        )
      );
    ctx.pieces.push(
      textPiece(
        ctx,
        f,
        `${c.id}:value`,
        inner,
        { ...vs, align: "right" },
        valueDyn(unit ? { text: unit, scale: us.size / vs.size } : void 0, 1),
        { color2: us.color, scale2: us.size / vs.size }
      )
    );
  } else {
    const labelH = hasLabel ? ls.size * 1.4 : 0;
    const unitH = unit ? us.size * 1.4 : 0;
    const valueH = Math.max(vs.size, inner.h - labelH - unitH);
    if (hasLabel)
      ctx.pieces.push(
        textPiece(
          ctx,
          f,
          `${c.id}:label`,
          { ...inner, h: labelH },
          ls,
          staticText(p.label, ls, alignOf(ls), 0)
        )
      );
    ctx.pieces.push(
      textPiece(
        ctx,
        f,
        `${c.id}:value`,
        { x: inner.x, y: inner.y + labelH, w: inner.w, h: valueH },
        vs,
        valueDyn(void 0, alignOf(vs))
      )
    );
    if (unit)
      ctx.pieces.push(
        textPiece(
          ctx,
          f,
          `${c.id}:unit`,
          { x: inner.x, y: inner.y + labelH + valueH, w: inner.w, h: unitH },
          us,
          staticText(unit, us, alignOf(us), 0)
        )
      );
  }
}
function buildGear(ctx, f) {
  const c = f.component;
  if (c.type !== "indicator.gear") return;
  const p = c.props;
  const abs = { x: f.absX, y: f.absY, w: c.width, h: c.height };
  const cb = c.binding ? compileBinding(c.binding) : compileBinding({
    signal: "transmission.gear",
    scale: 1,
    offset: 0,
    clamp: true,
    smoothing: 0,
    fallback: "dash"
  });
  if (p.background) {
    const bg = basePiece(ctx, f, `${c.id}:bg`, "panel", abs);
    const fu = fillUniforms(ctx, p.background, c.id);
    Object.assign(bg.colors, fu.colors);
    Object.assign(bg.statics, fu.statics);
    bg.colors["u_stroke"] = TRANSPARENT;
    bg.statics["u_shape"] = [p.radius, 0, 0, 0];
    bg.statics["u_div"] = [0, 0, 0, 0];
    bg.colors["u_divc"] = TRANSPARENT;
    ctx.pieces.push(bg);
  }
  const gs = { ...p.style, align: "center", baseline: "middle" };
  const ms = { ...p.modeStyle, align: "center", baseline: "middle" };
  const gearDyn = {
    kind: "gear",
    binding: cb,
    mapping: p.mapping,
    modeSignal: p.modeSignal,
    ...p.manualColor ? { manualColor: p.manualColor } : {}
  };
  if (p.showMode) {
    const total = gs.size + ms.size * 1.2;
    const top = abs.y + (abs.h - total) / 2;
    ctx.pieces.push(
      textPiece(ctx, f, `${c.id}:gear`, { x: abs.x, y: top, w: abs.w, h: gs.size }, gs, gearDyn)
    );
    ctx.pieces.push(
      textPiece(
        ctx,
        f,
        `${c.id}:mode`,
        { x: abs.x, y: top + gs.size, w: abs.w, h: ms.size * 1.2 },
        ms,
        { kind: "mode-text", modeSignal: p.modeSignal }
      )
    );
  } else {
    ctx.pieces.push(textPiece(ctx, f, `${c.id}:gear`, abs, gs, gearDyn));
  }
}
function buildShiftLights(ctx, f) {
  const c = f.component;
  if (c.type !== "indicator.shiftlights") return;
  const p = c.props;
  const abs = { x: f.absX, y: f.absY, w: c.width, h: c.height };
  const cb = c.binding ? compileBinding(c.binding) : void 0;
  const grow = p.glow ? Math.min(abs.w / p.count, abs.h) * 0.6 : 0;
  const piece = basePiece(ctx, f, c.id, "shiftlights", {
    x: abs.x - grow,
    y: abs.y - grow,
    w: abs.w + grow * 2,
    h: abs.h + grow * 2
  });
  piece.statics["u_cfg"] = [
    p.count,
    { circle: 0, rect: 1, pill: 2 }[p.shape],
    p.gap,
    p.glow ? 1 : 0
  ];
  piece.statics["u_lit"] = [0];
  piece.statics["u_flash"] = [0];
  piece.statics["u_sym"] = [p.symmetric ? 1 : 0];
  const colors = [];
  for (let i = 0; i < 32; i++) colors.push(p.colors[Math.min(i, p.colors.length - 1)]);
  piece.colorArrays = { u_colors: colors };
  piece.colors["u_off"] = p.offColor;
  if (grow > 0) {
    piece.statics["_inset"] = [grow];
  }
  if (cb)
    piece.dynamics.push({
      kind: "shiftlights",
      binding: cb,
      from: p.from,
      to: p.to,
      count: p.count,
      flashAbove: p.flashAbove,
      flashRateHz: p.flashRateHz
    });
  ctx.pieces.push(piece);
}
function buildClock(ctx, f) {
  const c = f.component;
  if (c.type !== "clock") return;
  const p = c.props;
  const abs = { x: f.absX, y: f.absY, w: c.width, h: c.height };
  const g = textLayerGeometry(abs, p.style);
  ctx.pieces.push(
    textPiece(ctx, f, c.id, abs, p.style, {
      kind: "clock",
      format: p.format,
      showSeconds: p.showSeconds,
      showSuffix: p.showSuffix,
      blinkColon: p.blinkColon,
      align: g.align
    })
  );
}
function buildTelltale(ctx, f) {
  const c = f.component;
  if (c.type !== "telltale") return;
  const p = c.props;
  const abs = { x: f.absX, y: f.absY, w: c.width, h: c.height };
  const cb = c.binding ? compileBinding(c.binding) : void 0;
  if (p.icon === "custom") {
    if (!p.asset || !ctx.theme.assets[p.asset]) {
      warn(
        ctx,
        "telltale.custom",
        "This custom telltale has no picture, so it is not drawn.",
        c.id,
        "Pick or import one under Icon picture."
      );
      return;
    }
    const size2 = Math.min(abs.w, abs.h);
    const piece2 = basePiece(ctx, f, c.id, "mask", {
      x: abs.x + (abs.w - size2) / 2,
      y: abs.y + (abs.h - size2) / 2,
      w: size2,
      h: size2
    });
    addTexture(ctx, piece2, p.asset, size2, size2, true, "u_mask");
    piece2.colors["u_color"] = p.offColor;
    if (cb)
      piece2.dynamics.push({
        kind: "telltale",
        binding: cb,
        onColor: p.onColor,
        offColor: p.offColor,
        hideWhenOff: p.hideWhenOff
      });
    ctx.pieces.push(piece2);
    return;
  }
  const size = Math.min(abs.w, abs.h);
  const piece = basePiece(ctx, f, c.id, "telltale", {
    x: abs.x + (abs.w - size) / 2,
    y: abs.y + (abs.h - size) / 2,
    w: size,
    h: size
  });
  piece.usesFont = true;
  piece.statics["u_icon"] = [ICON_IDS[p.icon] ?? 0];
  piece.statics["u_code_p"] = [0];
  piece.colors["u_color"] = p.offColor;
  if (cb)
    piece.dynamics.push({
      kind: "telltale",
      binding: cb,
      onColor: p.onColor,
      offColor: p.offColor,
      hideWhenOff: p.hideWhenOff
    });
  ctx.pieces.push(piece);
}
function buildAlert(ctx, f) {
  const c = f.component;
  if (c.type !== "alert") return;
  const p = c.props;
  const start = ctx.pieces.length;
  const at = (component) => ({ ...f, component });
  const named = (component, id) => ({
    ...component,
    id: `${c.id}~${id}`
  });
  const part = (type, id, x, w, props) => named(
    createComponent(type, {
      x: c.x + x,
      y: c.y,
      width: w,
      height: c.height,
      opacity: c.opacity,
      props
    }),
    id
  );
  const flat = (component, dx) => ({
    ...at(component),
    absX: f.absX + dx,
    absY: f.absY
  });
  buildShape(
    ctx,
    flat(part("rect", "box", 0, c.width, { fill: p.fill, stroke: p.stroke, radius: p.radius }), 0)
  );
  let left = 0;
  if (p.icon !== "none") {
    const size = Math.round(Math.min(c.height * 0.62, c.width * 0.3));
    const pad = Math.round((c.height - size) / 2);
    const icon = named(
      createComponent("telltale", {
        x: c.x + pad,
        y: c.y + pad,
        width: size,
        height: size,
        opacity: c.opacity,
        props: { icon: p.icon, asset: p.asset, onColor: p.iconColor, offColor: p.iconColor }
      }),
      "icon"
    );
    buildTelltale(ctx, { ...at(icon), absX: f.absX + pad, absY: f.absY + pad });
    left = pad * 2 + size;
  }
  const room = c.width - left;
  if (room >= 1)
    buildText(ctx, flat(part("text", "text", left, room, { text: p.text, style: p.style }), left));
  else
    warn(
      ctx,
      "alert.no-room",
      "The alert is too narrow for its icon and its text: only the icon is drawn.",
      c.id,
      "Make the alert wider than it is tall, or set its icon to none."
    );
  for (const piece of ctx.pieces.slice(start)) {
    piece.alert = c.id;
    piece.componentId = c.id;
    delete piece.visibleWhen;
  }
  const when = effective(ctx, c).visibleWhen;
  ctx.alerts.push({ id: c.id, priority: p.priority, flash: p.flash, ...when ? { when } : {} });
}
function buildStatusPanel(ctx, f) {
  const c = f.component;
  if (c.type !== "status.panel") return;
  const p = c.props;
  const abs = { x: f.absX, y: f.absY, w: c.width, h: c.height };
  if (p.background || p.divider) {
    const bg = basePiece(ctx, f, `${c.id}:bg`, "panel", abs);
    const fu = fillUniforms(ctx, p.background, c.id);
    Object.assign(bg.colors, fu.colors);
    Object.assign(bg.statics, fu.statics);
    bg.colors["u_stroke"] = TRANSPARENT;
    bg.statics["u_shape"] = [p.radius, 0, 0, 0];
    bg.statics["u_div"] = [
      p.divider ? p.rows.length - 1 : 0,
      p.rowHeight,
      p.padding,
      p.divider?.width ?? 0
    ];
    bg.colors["u_divc"] = p.divider?.color ?? TRANSPARENT;
    ctx.pieces.push(bg);
  }
  const ls = { ...p.labelStyle, align: "left", baseline: "middle" };
  const vs = { ...p.valueStyle, align: "right", baseline: "middle" };
  const us = { ...p.unitStyle };
  const scale2 = ls.size / vs.size;
  if (Math.abs(us.size - ls.size) > 2)
    info(
      ctx,
      "panel.unit-size",
      "Status panel units are drawn at the label size on the car.",
      c.id
    );
  p.rows.forEach((row, i) => {
    const rowBox = {
      x: abs.x + p.padding,
      y: abs.y + p.padding + i * p.rowHeight,
      w: abs.w - p.padding * 2,
      h: p.rowHeight
    };
    const cb = compileBinding(row.binding);
    const unit = row.showUnit ? unitSymbol(row.unit ?? cb.unit ?? getSignal(cb.signal)?.unit ?? "none") : "";
    ctx.pieces.push(
      textPiece(
        ctx,
        f,
        `${c.id}:row${i}`,
        rowBox,
        vs,
        {
          kind: "text",
          binding: cb,
          template: `${row.label}{value}`,
          format: row.format,
          align: 1,
          tracking: 0,
          uppercase: false,
          ...unit ? { secondary: { text: unit, scale: scale2 } } : {}
        },
        { color2: ls.color, scale2 }
      )
    );
  });
}
function buildMap(ctx, f) {
  const c = f.component;
  if (c.type !== "map") return;
  const p = c.props;
  const piece = basePiece(ctx, f, c.id, "map", {
    x: f.absX,
    y: f.absY,
    w: c.width,
    h: c.height
  });
  if (c.rotation !== 0) {
    warn(ctx, "map.rotation", "A map window is drawn unrotated on the car.", c.id);
    piece.rotation = 0;
    delete piece.statics["_pivot"];
  }
  piece.colors["u_fill"] = p.fill;
  piece.colors["u_stroke"] = p.stroke?.color ?? TRANSPARENT;
  piece.statics["u_shape"] = [
    Math.min(p.radius, piece.w / 2, piece.h / 2),
    p.stroke?.width ?? 0,
    0,
    0
  ];
  piece.statics["u_on"] = [0];
  if (p.fit === "contain") piece.statics["_fit"] = [1];
  ctx.pieces.push(piece);
}
function openMapWindow(ctx) {
  const map2 = ctx.pieces.find((p) => p.shader === "map");
  if (!map2) return;
  const over = (o) => o.x < map2.x + map2.w && o.x + o.w > map2.x && o.y < map2.y + map2.h && o.y + o.h > map2.y;
  const covering = /* @__PURE__ */ new Set();
  for (const p of ctx.pieces) {
    if (p === map2 || p.z > map2.z || !over(p)) continue;
    const shape = p.statics["u_shape"];
    if (p.shader === "flat" && shape && shape[0] === 0 && !p.rotation) {
      p.shader = "flat-hole";
      p.statics["u_hole"] = [map2.x - p.x, map2.y - p.y, map2.w, map2.h];
      p.statics["u_hole_r"] = [map2.statics["u_shape"][0]];
    } else covering.add(p.componentId);
  }
  for (const i of ctx.images) if (i.z < map2.z && over(i)) covering.add(i.componentId);
  for (const id of covering)
    warn(
      ctx,
      "map.covered",
      `"${id}" is under the map window in the layers but the car draws it over the map.`,
      id,
      "Move it out of the window, or use a plain rectangle there: rectangles are cut open for the map."
    );
}
function buildPieces(theme) {
  theme = resolveTextStyles(theme);
  const ctx = {
    theme,
    findings: [],
    pieces: [],
    images: [],
    alerts: [],
    textureRefs: [],
    assetRefs: [],
    z: 0,
    inherited: /* @__PURE__ */ new Map()
  };
  const flat = flattenComponents(theme.components);
  const hidden = /* @__PURE__ */ new Set();
  for (const f of flat) {
    const c = f.component;
    if (!c.visible || f.parents.some((p) => hidden.has(p))) {
      hidden.add(c.id);
      continue;
    }
    const parent = f.parents[f.parents.length - 1];
    const up = parent ? ctx.inherited.get(parent) : void 0;
    if (up) ctx.inherited.set(c.id, up);
    if (c.type === "group") {
      const own2 = effective(ctx, c);
      ctx.inherited.set(c.id, {
        opacity: own2.opacity,
        when: own2.visibleWhen ? [own2.visibleWhen] : []
      });
      if (c.rotation !== 0)
        warn(
          ctx,
          "group.rotation",
          "A rotated group is drawn unrotated on the car; rotate its components instead.",
          c.id
        );
    }
    switch (c.type) {
      case "rect":
      case "ellipse":
      case "line":
      case "arc":
        buildShape(ctx, f);
        break;
      case "text":
        buildText(ctx, f);
        break;
      case "image":
        buildImage(ctx, f);
        break;
      case "gauge.arc":
        buildArcGauge(ctx, f, c);
        break;
      case "gauge.bar":
        buildBarGauge(ctx, f, c);
        break;
      case "value.digital":
        buildDigital(ctx, f);
        break;
      case "indicator.gear":
        buildGear(ctx, f);
        break;
      case "indicator.shiftlights":
        buildShiftLights(ctx, f);
        break;
      case "clock":
        buildClock(ctx, f);
        break;
      case "telltale":
        buildTelltale(ctx, f);
        break;
      case "status.panel":
        buildStatusPanel(ctx, f);
        break;
      case "alert":
        buildAlert(ctx, f);
        break;
      case "map":
        buildMap(ctx, f);
        break;
      case "group":
        if (c.props.clip)
          info(ctx, "group.clip", "Group clipping is not applied on the car.", c.id);
        break;
    }
  }
  openMapWindow(ctx);
  return {
    pieces: ctx.pieces,
    images: ctx.images,
    alerts: ctx.alerts,
    textureRefs: ctx.textureRefs,
    findings: ctx.findings,
    assetRefs: ctx.assetRefs
  };
}

// .cache/idv7lol/packages/theme-compiler/src/options.ts
function themeWithChoices(raw, choices) {
  const r = ThemeSchema.safeParse(applyThemeOptions(raw, choices));
  if (r.success) return { ok: true, theme: r.data };
  return {
    ok: false,
    issues: r.error.issues.map((i) => ({ path: formatPath(i.path), message: i.message }))
  };
}
var UNIT_CHOICE = {
  speed: { speed: "mph" },
  temperature: { temperature: "fahrenheit" },
  pressure: { pressure: "psi" }
};
function lineupProblem(base, other) {
  if (base.pieces.length + base.images.length !== other.pieces.length + other.images.length)
    return `it needs ${other.pieces.length + other.images.length} layers where the theme has ${base.pieces.length + base.images.length}`;
  if (base.pieces.length !== other.pieces.length || base.images.length !== other.images.length)
    return "it turns a picture into a drawn layer or back";
  for (let i = 0; i < base.pieces.length; i++) {
    const a = base.pieces[i];
    const b = other.pieces[i];
    if (a.key !== b.key || a.shader !== b.shader)
      return `"${a.componentId}" becomes another kind of layer (${a.shader} \u2192 ${b.shader})`;
    if (JSON.stringify(a.texture ?? null) !== JSON.stringify(b.texture ?? null))
      return `"${a.componentId}" samples another picture`;
  }
  for (let i = 0; i < base.images.length; i++) {
    const a = base.images[i];
    const b = other.images[i];
    if (a.key !== b.key || a.file !== b.file || a.iw !== b.iw || a.ih !== b.ih || JSON.stringify(a.sprite ?? null) !== JSON.stringify(b.sprite ?? null))
      return `picture "${a.componentId}" changes size, file or frames (a value may change only its place, opacity or turn)`;
  }
  return null;
}
function changedPieces(base, other) {
  const out = {};
  for (let i = 0; i < base.length; i++)
    if (JSON.stringify(base[i]) !== JSON.stringify(other[i])) out[other[i].key] = other[i];
  return out;
}
function changedImages(base, other) {
  const out = {};
  for (let i = 0; i < base.length; i++)
    if (JSON.stringify(base[i]) !== JSON.stringify(other[i])) out[other[i].key] = other[i];
  return out;
}
function withCodeP(pieces, codeP) {
  if (codeP !== void 0) {
    for (const p of pieces) if (p.shader === "telltale") p.statics["u_code_p"] = [codeP];
  }
  return pieces;
}
function checkOptions(raw) {
  const out = [];
  const options = raw.options ?? [];
  if (!options.length) return out;
  const err = (code, message, path, extra = {}) => out.push({ severity: "error", code, message, path, ...extra });
  const byId = new Map(flattenComponents(raw.components).map((f) => [f.component.id, f.component]));
  const base = themeWithChoices(raw, {});
  if (!base.ok) {
    for (const i of base.issues)
      err("option.schema", `With every option at its default: ${i.message}`, i.path);
    return out;
  }
  const baseBuild = buildPieces(base.theme);
  options.forEach((o, oi) => {
    const at = `options[${oi}]`;
    if (o.kind === "slot")
      o.targets.forEach((id, ti) => {
        const c = byId.get(id);
        if (!c)
          err(
            "option.component",
            `Slot "${o.label}" shows in "${id}", which the theme doesn't have.`,
            `${at}.targets[${ti}]`
          );
        else if (!c.binding)
          err(
            "option.binding",
            `Slot "${o.label}": "${id}" shows no reading (it has no binding).`,
            `${at}.targets[${ti}]`,
            { componentId: id }
          );
      });
    o.values.forEach((v, vi) => {
      const vat = `${at}.values[${vi}]`;
      v.set.forEach((p, pi) => {
        if (!byId.has(p.component))
          err(
            "option.component",
            `Option "${o.label}", value "${v.label}" changes "${p.component}", which the theme doesn't have.`,
            `${vat}.set[${pi}].component`
          );
      });
      if (v.signal) {
        const def = getSignal(v.signal);
        if (!def)
          err("option.signal", `Slot "${o.label}": unknown signal "${v.signal}".`, `${vat}.signal`);
        else if (v.binding?.unit && !sameDimension(def.unit, v.binding.unit))
          err(
            "option.unit",
            `Slot "${o.label}": "${v.signal}" cannot be shown in ${v.binding.unit}.`,
            `${vat}.binding.unit`
          );
      }
      if (v.id === defaultValueOf(o)) return;
      const variant = themeWithChoices(raw, { [o.id]: v.id });
      if (!variant.ok) {
        for (const i of variant.issues)
          err("option.schema", `Option "${o.label}", value "${v.label}": ${i.message}`, i.path);
        return;
      }
      const why = lineupProblem(baseBuild, buildPieces(variant.theme));
      if (why)
        err(
          "option.layers",
          `Option "${o.label}", value "${v.label}" cannot be swapped in on the car: ${why}.`,
          vat,
          {
            hint: "An option may change colours, texts, sizes, places and signals, not which layers exist. Hide with opacity 0."
          }
        );
    });
  });
  const owner = /* @__PURE__ */ new Map();
  for (const o of options)
    for (const id of /* @__PURE__ */ new Set([
      ...o.kind === "slot" ? o.targets : [],
      ...o.values.flatMap((v) => v.set.map((p) => p.component))
    ])) {
      const first = owner.get(id);
      if (first && first !== o.id)
        out.push({
          severity: "warning",
          code: "option.overlap",
          message: `Options "${first}" and "${o.id}" both change "${id}"; where they disagree the later one wins.`,
          componentId: id
        });
      else owner.set(id, o.id);
    }
  return out;
}
function compileOptions(raw, base, codeP) {
  const signals = /* @__PURE__ */ new Set();
  const options = [];
  for (const o of raw.options ?? []) {
    const def = defaultValueOf(o);
    const tokens = optionTokens(o);
    const compiled = {
      id: o.id,
      label: o.label,
      kind: o.kind,
      default: def,
      values: []
    };
    for (const v of o.values) {
      if (v.signal) signals.add(v.signal);
      const value = { id: v.id, label: v.label };
      if (v.signal) value.signal = v.signal;
      if (v.id !== def) {
        const variant = themeWithChoices(raw, { [o.id]: v.id });
        if (!variant.ok) continue;
        const build = buildPieces(variant.theme);
        withCodeP(build.pieces, codeP);
        if (lineupProblem(base, build)) continue;
        const pieces = changedPieces(base.pieces, build.pieces);
        if (Object.keys(pieces).length) value.pieces = pieces;
        const images = changedImages(base.images, build.images);
        if (Object.keys(images).length) value.images = images;
        if (tokens.length)
          value.palettes = Object.fromEntries(
            Object.entries(variant.theme.palettes).map(([id, p]) => [
              id,
              Object.fromEntries(tokens.filter((t) => p.colors[t]).map((t) => [t, p.colors[t]]))
            ])
          );
        if (value.pieces) {
          const units = {};
          for (const group of UNIT_GROUPS) {
            const other = convertThemeUnits(variant.theme, UNIT_CHOICE[group]);
            if (!other.changed.length) continue;
            const ob = buildPieces(other.theme);
            withCodeP(ob.pieces, codeP);
            if (ob.pieces.length !== build.pieces.length) continue;
            const diff = changedPieces(build.pieces, ob.pieces);
            const mine = Object.fromEntries(
              Object.entries(diff).filter(([k]) => k in value.pieces)
            );
            if (Object.keys(mine).length) units[group] = mine;
          }
          if (Object.keys(units).length) value.units = units;
        }
      }
      compiled.values.push(value);
    }
    options.push(compiled);
  }
  return { options, signals: [...signals] };
}

// .cache/idv7lol/packages/theme-compiler/src/font/glyphs.ts
var GLYPHS = `0123456789-\xB0PRNDSMOILCATEHKXFUGBVYWQJZ/ .:%+,'!|()abcdefghijklmnopqrstuvwxyz~<>=#&*?_"`;
var ATLAS_COLS = 32;
var ATLAS_ROWS = Math.ceil(GLYPHS.length / ATLAS_COLS);
function codeOf(ch) {
  let i = GLYPHS.indexOf(ch);
  if (i < 0 && ch !== ch.toUpperCase()) i = GLYPHS.indexOf(ch.toUpperCase());
  return i;
}
function hasGlyph(ch) {
  return codeOf(ch) >= 0;
}
function missingGlyphs(text) {
  const out = /* @__PURE__ */ new Set();
  for (const ch of text) if (ch !== "{" && ch !== "}" && !hasGlyph(ch)) out.add(ch);
  return [...out];
}

// .cache/idv7lol/packages/theme-compiler/src/validate.ts
var INFORMATIVE_TYPES = /* @__PURE__ */ new Set([
  "text",
  "gauge.arc",
  "gauge.bar",
  "value.digital",
  "indicator.gear",
  "indicator.shiftlights",
  "clock",
  "telltale",
  "status.panel",
  "alert"
]);
function bindingRange(b) {
  if (!b) return { min: 0, max: 100 };
  const def = getSignal(b.signal);
  const shown = (v) => {
    let out = v;
    if (def && b.unit && b.unit !== def.unit) {
      try {
        out = convert(out, def.unit, b.unit);
      } catch {
      }
    }
    return out * b.scale + b.offset;
  };
  const lo = def ? shown(def.min) : 0;
  const hi = def ? shown(def.max) : 1;
  return { min: b.min ?? Math.min(lo, hi), max: b.max ?? Math.max(lo, hi) };
}
var Collector = class {
  findings = [];
  error(code, message, extra = {}) {
    this.findings.push({ severity: "error", code, message, ...extra });
  }
  warning(code, message, extra = {}) {
    this.findings.push({ severity: "warning", code, message, ...extra });
  }
  info(code, message, extra = {}) {
    this.findings.push({ severity: "info", code, message, ...extra });
  }
};
function* colorsOf(value, path) {
  if (typeof value === "string") {
    if (value.startsWith("$")) yield { color: value, path };
    return;
  }
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) yield* colorsOf(value[i], `${path}[${i}]`);
    return;
  }
  if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) yield* colorsOf(v, path ? `${path}.${k}` : k);
  }
}
function* conditionSignals(c) {
  if (!c) return;
  if ("all" in c) for (const x of c.all) yield* conditionSignals(x);
  else if ("any" in c) for (const x of c.any) yield* conditionSignals(x);
  else if ("not" in c) yield* conditionSignals(c.not);
  else yield c.signal;
}
function fillColor(f) {
  if (!f) return void 0;
  return typeof f === "string" ? f : f.stops[0]?.color;
}
function drawnBottom(absY, c) {
  if (c.type !== "gauge.arc" && c.type !== "arc") return absY + c.height;
  const r = Math.min(c.width, c.height) / 2;
  const { startAngle, sweepAngle } = c.props;
  let low = -1;
  for (let i = 0; i <= 64; i++) {
    const a = (startAngle + sweepAngle * i / 64) * Math.PI / 180;
    low = Math.max(low, Math.sin(a));
  }
  const rel = ((90 - startAngle) % 360 + 360) % 360;
  const relNeg = ((startAngle - 90) % 360 + 360) % 360;
  if (sweepAngle >= 0 && rel <= sweepAngle || sweepAngle < 0 && relNeg <= -sweepAngle) low = 1;
  return absY + c.height / 2 + r * low;
}
function validateTheme(doc) {
  const out = new Collector();
  const parsed = parseTheme(doc);
  if (!parsed.ok) {
    for (const i of parsed.issues) out.error(`schema.${i.code}`, i.message, { path: i.path });
    return finish(out);
  }
  const optionFindings = checkOptions(parsed.theme);
  out.findings.push(...optionFindings);
  const withDefaults = themeWithChoices(parsed.theme, {});
  if (!withDefaults.ok) return finish(out);
  const theme = resolveTextStyles(withDefaults.theme);
  for (const id of unknownTextStyles(theme))
    out.warning(
      "text.style-unknown",
      `A text uses the style "${id}", which the theme doesn't have.`,
      {
        hint: "Pick another style or detach it in the Inspector."
      }
    );
  const profile = getProfile(theme.vehicleProfile);
  const display = getDisplayProfile(theme.target.display);
  if (!display)
    out.error("target.display", `Unknown display profile "${theme.target.display}".`, {
      path: "target.display"
    });
  else {
    if (display.width !== theme.layout.width || display.height !== theme.layout.height) {
      out.error(
        "layout.size",
        `Layout is ${theme.layout.width}\xD7${theme.layout.height} but the display "${display.name}" is ${display.width}\xD7${display.height}.`,
        { path: "layout" }
      );
    }
    if (!display.verified)
      out.info(
        "target.unverified",
        `Display profile "${display.id}" has not been verified on a car by idv7lol yet.`
      );
  }
  if (!profile)
    out.error("profile.unknown", `Unknown vehicle profile "${theme.vehicleProfile}".`, {
      path: "vehicleProfile"
    });
  const paletteIds = Object.keys(theme.palettes);
  if (!theme.palettes[theme.palette.default])
    out.error("palette.default", `Default palette "${theme.palette.default}" does not exist.`, {
      path: "palette.default"
    });
  for (const [mode, id] of Object.entries(theme.palette.byDriveMode)) {
    if (id && !theme.palettes[id])
      out.error("palette.drive-mode", `Palette "${id}" for driving mode ${mode} does not exist.`, {
        path: `palette.byDriveMode.${mode}`
      });
  }
  for (const [id, pal] of Object.entries(theme.palettes)) {
    for (const token of REQUIRED_PALETTE_TOKENS) {
      if (!pal.colors[token])
        out.error(
          "palette.missing-token",
          `Palette "${id}" lacks the required token "$${token}".`,
          { path: `palettes.${id}.colors.${token}` }
        );
    }
    const bg = parseColor(pal.colors["background"] ?? "#000");
    const text = parseColor(pal.colors["text"] ?? "#fff");
    const muted = parseColor(pal.colors["text-muted"] ?? "#888");
    if (contrastRatio(bg, text) < 4.5)
      out.warning(
        "palette.contrast",
        `Palette "${id}": text on background has low contrast (${contrastRatio(bg, text).toFixed(1)}:1, aim for 4.5:1).`,
        { path: `palettes.${id}` }
      );
    if (contrastRatio(bg, muted) < 3)
      out.warning(
        "palette.contrast-muted",
        `Palette "${id}": muted text on background is hard to read (${contrastRatio(bg, muted).toFixed(1)}:1).`,
        { path: `palettes.${id}` }
      );
  }
  const usedTokens = /* @__PURE__ */ new Set();
  for (const { color, path } of colorsOf(
    { layout: theme.layout, components: theme.components, animations: theme.animations },
    ""
  )) {
    const token = color.slice(1);
    usedTokens.add(token);
    const missingIn = paletteIds.filter((id) => !theme.palettes[id].colors[token]);
    if (missingIn.length)
      out.error(
        "palette.unknown-token",
        `Colour token "${color}" is not defined in palette(s): ${missingIn.join(", ")}.`,
        { path }
      );
  }
  if (!usedTokens.has("background") && typeof theme.layout.background === "string" && !theme.layout.background.startsWith("$")) {
    out.info(
      "layout.background-literal",
      "The layout background is a literal colour; palettes cannot change it."
    );
  }
  const flat = flattenComponents(theme.components);
  const ids = /* @__PURE__ */ new Map();
  for (const f of flat) ids.set(f.component.id, (ids.get(f.component.id) ?? 0) + 1);
  for (const [id, n] of ids)
    if (n > 1)
      out.error("component.duplicate-id", `Component id "${id}" is used ${n} times.`, {
        componentId: id
      });
  for (const f of flat) {
    const c = f.component;
    const cid = c.id;
    for (const { path } of styleFonts(c)) {
      const fontId = path.value;
      if (!theme.fonts[fontId])
        out.error("font.unknown", `Font "${fontId}" is not defined in the theme's fonts.`, {
          componentId: cid,
          path: path.path
        });
    }
    const bindings = [
      { b: c.binding, path: "binding" }
    ];
    if (c.type === "status.panel")
      c.props.rows.forEach(
        (r, i) => bindings.push({ b: r.binding, path: `props.rows[${i}].binding` })
      );
    for (const { b, path } of bindings) {
      if (!b) continue;
      const def = getSignal(b.signal);
      if (!def) {
        out.error("signal.unknown", `Signal "${b.signal}" is not in the catalog.`, {
          componentId: cid,
          path
        });
        continue;
      }
      if (profile && !profileHasSignal(profile, b.signal))
        out.warning(
          "signal.profile",
          `Signal "${b.signal}" is not available on vehicle profile "${profile.name}"; the component will show its fallback.`,
          { componentId: cid, path }
        );
      if (def.availability === "experimental")
        out.warning(
          "signal.experimental",
          `Signal "${b.signal}" is experimental and not verified on real hardware.`,
          { componentId: cid, path }
        );
      else if (def.availability === "model-dependent")
        out.info(
          "signal.model-dependent",
          `Signal "${b.signal}" depends on the engine/model (${def.description}).`,
          { componentId: cid, path }
        );
      if (b.unit && !sameDimension(def.unit, b.unit))
        out.error("binding.unit", `Unit "${b.unit}" cannot display "${b.signal}" (${def.unit}).`, {
          componentId: cid,
          path: `${path}.unit`
        });
      if (b.min !== void 0 && b.max !== void 0 && b.min >= b.max)
        out.error("binding.range", `Binding range min (${b.min}) must be below max (${b.max}).`, {
          componentId: cid,
          path
        });
      if (def.kind !== "number" && (c.type === "gauge.arc" || c.type === "gauge.bar" || c.type === "indicator.shiftlights")) {
        out.warning(
          "binding.kind",
          `Signal "${b.signal}" is ${def.kind}; a gauge expects a number.`,
          { componentId: cid, path }
        );
      }
    }
    if ((c.type === "gauge.arc" || c.type === "gauge.bar" || c.type === "value.digital" || c.type === "indicator.shiftlights") && !c.binding) {
      out.warning(
        "binding.missing",
        `${c.type} "${cid}" has no signal bound and will show nothing useful.`,
        { componentId: cid, path: "binding" }
      );
    }
    for (const s of conditionSignals(c.visibleWhen))
      if (!getSignal(s))
        out.error("signal.unknown", `Condition uses unknown signal "${s}".`, {
          componentId: cid,
          path: "visibleWhen"
        });
    c.animations.forEach((a, i) => {
      if (!theme.animations[a.clip])
        out.error("animation.unknown", `Animation clip "${a.clip}" does not exist.`, {
          componentId: cid,
          path: `animations[${i}].clip`
        });
      if (a.trigger.on === "change" && !getSignal(a.trigger.signal))
        out.error(
          "signal.unknown",
          `Animation trigger uses unknown signal "${a.trigger.signal}".`,
          { componentId: cid, path: `animations[${i}].trigger` }
        );
      if ("condition" in a.trigger) {
        for (const s of conditionSignals(a.trigger.condition))
          if (!getSignal(s))
            out.error("signal.unknown", `Animation trigger uses unknown signal "${s}".`, {
              componentId: cid,
              path: `animations[${i}].trigger`
            });
      }
    });
    if (c.type === "image" && c.props.speedFrom && !getSignal(c.props.speedFrom.signal))
      out.error(
        "signal.unknown",
        `The animation's speed follows unknown signal "${c.props.speedFrom.signal}".`,
        { componentId: cid, path: "props.speedFrom.signal" }
      );
    if (c.type === "image" && !theme.assets[c.props.asset])
      out.error("asset.unknown", `Image asset "${c.props.asset}" is not defined.`, {
        componentId: cid,
        path: "props.asset"
      });
    if (c.type === "telltale" && c.props.icon === "custom" && (!c.props.asset || !theme.assets[c.props.asset]))
      out.error("asset.unknown", `Custom telltale needs an existing asset.`, {
        componentId: cid,
        path: "props.asset"
      });
    const zones = c.type === "gauge.arc" || c.type === "gauge.bar" ? c.props.fill.zones : c.type === "value.digital" ? c.props.zones : [];
    zones.forEach((z2, i) => {
      if (z2.from >= z2.to)
        out.error("zone.range", `Zone ${i} of "${cid}" has from (${z2.from}) \u2265 to (${z2.to}).`, {
          componentId: cid,
          path: `zones[${i}]`
        });
    });
    for (const text of literalTexts(c)) {
      const missing = missingGlyphs(text);
      if (missing.length)
        out.warning(
          "text.glyphs",
          `"${text.slice(0, 24)}" uses characters the car font cannot draw: ${missing.map((m) => `"${m}"`).join(" ")}.`,
          { componentId: cid, hint: "They are skipped on the car; the preview still shows them." }
        );
    }
    if (c.type === "gauge.arc") {
      const { min, max } = bindingRange(c.binding);
      const pair = arcLabelOverlap(c, min, max);
      if (pair)
        out.warning(
          "gauge.labels-overlap",
          `Numerals of "${cid}" run into each other ("${pair[0]}" and "${pair[1]}").`,
          {
            componentId: cid,
            hint: "Label fewer ticks (Labels \u203A every), use a divisor, shrink the numerals or make the gauge bigger."
          }
        );
    }
    const textColor = textColorOf(c);
    if (textColor && INFORMATIVE_TYPES.has(c.type)) {
      for (const [pid, pal] of Object.entries(theme.palettes)) {
        const fg = textColor.startsWith("$") ? pal.colors[textColor.slice(1)] : textColor;
        const bgRef = fillColor(theme.layout.background) ?? "#000";
        const bg = bgRef.startsWith("$") ? pal.colors[bgRef.slice(1)] : bgRef;
        if (fg && bg && bg !== "transparent") {
          const ratio = contrastRatio(parseColor(fg), parseColor(bg));
          if (ratio < 3)
            out.warning(
              "legibility.contrast",
              `"${cid}" text has low contrast against the background in palette "${pid}" (${ratio.toFixed(1)}:1).`,
              { componentId: cid }
            );
        }
      }
    }
  }
  for (const id of outOfBounds(theme))
    out.warning(
      "layout.out-of-bounds",
      `Component "${id}" extends outside the ${theme.layout.width}\xD7${theme.layout.height} layout.`,
      { componentId: id }
    );
  for (const o of reservedZoneOverlaps(theme)) {
    const c = flat.find((f) => f.component.id === o.componentId)?.component;
    if (!c) continue;
    if (o.zone.kind === "keep-clear" && INFORMATIVE_TYPES.has(c.type))
      out.error(
        "layout.keep-clear",
        `Component "${o.componentId}" enters the keep-clear zone "${o.zone.name}" (not visible on the car's glass).`,
        { componentId: o.componentId, hint: "Move or shrink the component." }
      );
    else if (o.zone.kind === "keep-clear")
      out.info(
        "layout.keep-clear-decor",
        `Decorative "${o.componentId}" extends into "${o.zone.name}"; that part is not visible on the car.`,
        { componentId: o.componentId }
      );
    else if (o.zone.kind === "factory" && INFORMATIVE_TYPES.has(c.type))
      out.warning(
        "layout.reserved",
        `Component "${o.componentId}" overlaps "${o.zone.name}", where the factory cluster draws over custom content.`,
        { componentId: o.componentId, hint: "Keep essential readings out of factory zones." }
      );
    else if (o.zone.kind === "factory")
      out.info(
        "layout.reserved-decor",
        `Decorative "${o.componentId}" overlaps "${o.zone.name}"; it will be partly hidden by factory content.`,
        { componentId: o.componentId }
      );
  }
  const strip = display?.reservedZones.find((z2) => z2.id === "bottom-strip");
  if (strip) {
    for (const f of flat) {
      const c = f.component;
      if (c.type === "group" || !c.visible || c.rotation) continue;
      if (drawnBottom(f.absY, c) <= strip.y) continue;
      if (INFORMATIVE_TYPES.has(c.type))
        out.warning(
          "layout.bottom-strip",
          `"${c.id}" reaches below y ${strip.y}; by default the car shows its own bottom strip there and cuts the layout off.`,
          {
            componentId: c.id,
            hint: `Keep readings above y ${strip.y}. The car app's setting Bottom strip > Covered by the layout draws it whole, but some cars then show black boxes.`
          }
        );
      else
        out.info(
          "layout.bottom-strip-decor",
          `"${c.id}" reaches below y ${strip.y}; by default the car cuts it off there so the cluster's own bottom strip shows.`,
          { componentId: c.id }
        );
    }
  }
  {
    const maps = flat.filter((f) => f.component.type === "map" && f.component.visible);
    for (const f of maps.slice(1))
      out.error(
        "map.multiple",
        `"${f.component.id}" is a second map window; the car shows one map.`,
        {
          componentId: f.component.id,
          hint: "Keep one map window in the theme."
        }
      );
    for (const f of maps) {
      const c = f.component;
      if (c.width < MAP_MIN_SIZE.width || c.height < MAP_MIN_SIZE.height)
        out.error(
          "map.small",
          `"${c.id}" is ${Math.round(c.width)}x${Math.round(c.height)}; the car draws no map smaller than ${MAP_MIN_SIZE.width}x${MAP_MIN_SIZE.height}.`,
          { componentId: c.id }
        );
      if (f.absX < 0 || f.absY < 0 || f.absX + c.width > theme.layout.width || f.absY + c.height > theme.layout.height)
        out.error(
          "map.outside",
          `"${c.id}" must be inside the layout; the car refuses a map window that is not.`,
          {
            componentId: c.id
          }
        );
    }
    if (maps.length)
      out.info(
        "map.needs",
        "The map window shows a map only while another app draws one on the cluster (Waze, Android Auto or CarPlay maps through waze-on-cluster) and cluster-render is 0.8.2 or newer; otherwise it shows its fill.",
        { componentId: maps[0].component.id }
      );
  }
  const build = buildPieces(theme);
  out.findings.push(...build.findings);
  const layers = build.pieces.length + build.images.length;
  {
    const W = theme.layout.width;
    const H = theme.layout.height;
    const far = /* @__PURE__ */ new Set();
    for (const p of [...build.pieces, ...build.images])
      if (p.x < -W || p.y < -H || p.x + p.w > 2 * W || p.y + p.h > 2 * H) far.add(p.componentId);
    for (const id of far)
      out.error(
        "layout.too-large",
        `"${id}" needs a layer that reaches more than a panel's size outside the layout; the car refuses the theme.`,
        {
          componentId: id,
          hint: "Make its box smaller: a smaller circle with a wider sweep draws the same arc."
        }
      );
  }
  if (layers > RENDERER_LIMITS.layersPerApp)
    out.error(
      "budget.layers",
      `The theme needs ${layers} renderer layers; the cluster renderer allows ${RENDERER_LIMITS.layersPerApp} per app.`,
      { hint: "Remove components or merge texts; see the Layers panel cost column." }
    );
  else if (layers > RENDERER_LIMITS.layersRecommended)
    out.warning(
      "budget.layers",
      `The theme needs ${layers} renderer layers; keep it under ${RENDERER_LIMITS.layersRecommended} so other apps still fit (hard limit ${RENDERER_LIMITS.layersPerApp}).`
    );
  if (layers === 0) out.warning("budget.empty", "The theme has no visible components.");
  const atlasBytes = new Set(Object.values(theme.fonts).map((f) => f.family)).size * 344064;
  const sprites = build.images.filter((i) => i.sprite).length;
  const textures = build.pieces.filter((p) => p.texture).length;
  if (sprites + textures + 1 > RENDERER_LIMITS.assetsPerClient) {
    out.error(
      "budget.assets",
      `${sprites} animations and ${textures} custom icons or needle pictures are placed but the car allows ${RENDERER_LIMITS.assetsPerClient - 1} together.`,
      { hint: "Remove some animations, custom icons or needle pictures from the layout." }
    );
  }
  const imageBytes = build.images.reduce(
    (sum, i) => sum + (i.format === "etc2rgba" ? i.iw * i.ih : 2 * i.iw * i.ih * 4),
    0
  );
  const textureBytes = build.pieces.reduce(
    (sum, p) => sum + (p.texture ? 2 * p.texture.w * p.texture.h * (p.texture.format === "r8" ? 1 : 4) : 0),
    0
  );
  if (imageBytes + textureBytes > 0) {
    const mib = (n) => (n / (1024 * 1024)).toFixed(1);
    const total = imageBytes + textureBytes + 2 * atlasBytes;
    const limit = RENDERER_LIMITS.pixelMemoryBytes;
    if (total > limit) {
      out.error(
        "budget.images",
        `Images need ${mib(total)} MiB of renderer memory; the cluster renderer has ${mib(limit)} MiB for all apps.`,
        {
          hint: "Make images smaller or remove some: memory depends on their size on the cluster."
        }
      );
    } else if (total > limit * 0.6) {
      out.warning(
        "budget.images",
        `Images need ${mib(total)} MiB of the renderer's ${mib(limit)} MiB, shared with other apps.`,
        { hint: "Smaller images leave room for other apps and load faster." }
      );
    }
  }
  for (const [kind, src] of Object.entries(SHADERS))
    for (const p of lintShader(src)) out.error("shader.lint", `Shader ${kind}: ${p}`);
  const report = finish(out);
  report.theme = theme;
  report.layers = layers;
  return report;
}
function finish(out) {
  const errors = out.findings.filter((f) => f.severity === "error");
  const warnings = out.findings.filter((f) => f.severity === "warning");
  const infos = out.findings.filter((f) => f.severity === "info");
  return { ok: errors.length === 0, errors, warnings, infos };
}
function* styleFonts(c) {
  const walk3 = function* (v, path) {
    if (!v || typeof v !== "object") return;
    if (Array.isArray(v)) {
      for (let i = 0; i < v.length; i++) yield* walk3(v[i], `${path}[${i}]`);
      return;
    }
    const o = v;
    if (typeof o["font"] === "string" && typeof o["size"] === "number")
      yield { path: { path: `${path}.font`, value: o["font"] } };
    for (const [k, val] of Object.entries(o))
      if (k !== "children") yield* walk3(val, path ? `${path}.${k}` : k);
  };
  yield* walk3(c.props, "props");
}
function* literalTexts(c) {
  switch (c.type) {
    case "text":
      yield c.props.text.replace(/\{value\}|\{unit\}/g, "");
      break;
    case "value.digital":
      if (c.props.label) yield c.props.label;
      break;
    case "status.panel":
      for (const r of c.props.rows) yield r.label;
      break;
    case "indicator.gear":
      for (const v of Object.values(c.props.mapping)) yield v;
      break;
    case "alert":
      yield c.props.text;
      break;
  }
}
function textColorOf(c) {
  switch (c.type) {
    case "text":
      return c.props.style.color;
    case "value.digital":
      return c.props.valueStyle.color;
    case "clock":
      return c.props.style.color;
    case "indicator.gear":
      return c.props.style.color;
    case "status.panel":
      return c.props.valueStyle.color;
    case "alert":
      return c.props.style.color;
    case "gauge.arc":
      return c.props.labels.show ? c.props.labels.style.color : void 0;
    default:
      return void 0;
  }
}

// .cache/idv7lol/packages/theme-compiler/src/etc2.ts
var ETC1_TABLES = [
  [2, 8],
  [5, 17],
  [9, 29],
  [13, 42],
  [18, 60],
  [24, 80],
  [33, 106],
  [47, 183]
];
var MODS = ETC1_TABLES.map(([a, b]) => [a, b, -a, -b]);
var EAC_TABLES = [
  [-3, -6, -9, -15, 2, 5, 8, 14],
  [-3, -7, -10, -13, 2, 6, 9, 12],
  [-2, -5, -8, -13, 1, 4, 7, 12],
  [-2, -4, -6, -13, 1, 3, 5, 12],
  [-3, -6, -8, -12, 2, 5, 7, 11],
  [-3, -7, -9, -11, 2, 6, 8, 10],
  [-4, -7, -8, -11, 3, 6, 7, 10],
  [-3, -5, -8, -11, 2, 4, 7, 10],
  [-2, -6, -8, -10, 1, 5, 7, 9],
  [-2, -5, -8, -10, 1, 4, 7, 9],
  [-2, -4, -8, -10, 1, 3, 7, 9],
  [-2, -5, -7, -10, 1, 4, 6, 9],
  [-3, -4, -7, -10, 2, 3, 6, 9],
  [-1, -2, -3, -10, 0, 1, 2, 9],
  [-4, -6, -8, -9, 3, 5, 7, 8],
  [-3, -5, -7, -9, 2, 4, 6, 8]
];
var SUBS = [
  [
    [0, 1, 2, 3, 4, 5, 6, 7],
    [8, 9, 10, 11, 12, 13, 14, 15]
  ],
  // flip 0: left, right (2×4)
  [
    [0, 1, 4, 5, 8, 9, 12, 13],
    [2, 3, 6, 7, 10, 11, 14, 15]
  ]
  // flip 1: top, bottom (4×2)
];
var clamp255 = (v) => v < 0 ? 0 : v > 255 ? 255 : v;
var ex4 = (q) => q * 17;
var ex5 = (q) => q << 3 | q >> 2;
function etc2Bytes(w, h) {
  return w / 4 * (h / 4) * 16;
}
function fitSub(px, wt, sub, base) {
  let best = { err: Infinity, table: 0, idx: [] };
  for (let t = 0; t < 8; t++) {
    const mods = MODS[t];
    let err = 0;
    const idx = [];
    for (const p of sub) {
      const r = px[p * 3], g = px[p * 3 + 1], b = px[p * 3 + 2];
      let pe = Infinity, pm = 0;
      for (let m = 0; m < 4; m++) {
        const d = mods[m];
        const dr = r - clamp255(base[0] + d), dg = g - clamp255(base[1] + d), db = b - clamp255(base[2] + d);
        const e = dr * dr + dg * dg + db * db;
        if (e < pe) {
          pe = e;
          pm = m;
        }
      }
      err += pe * wt[p];
      idx.push(pm);
      if (err >= best.err) break;
    }
    if (err < best.err) best = { err, table: t, idx };
  }
  return best;
}
function average(px, wt, sub) {
  let r = 0, g = 0, b = 0, w = 0;
  for (const p of sub) {
    r += px[p * 3] * wt[p];
    g += px[p * 3 + 1] * wt[p];
    b += px[p * 3 + 2] * wt[p];
    w += wt[p];
  }
  return [r / w, g / w, b / w];
}
function candidates(avg, max) {
  const q = avg.map((v) => Math.min(max, Math.max(0, Math.round(v * max / 255))));
  const out = [q];
  for (const s of [-1, 1]) out.push(q.map((v) => Math.min(max, Math.max(0, v + s))));
  return out;
}
function encodeColour(px, wt, out, o) {
  let best = null;
  for (let flip = 0; flip < 2; flip++) {
    const [s12, s22] = SUBS[flip];
    const a1 = average(px, wt, s12), a2 = average(px, wt, s22);
    let b1 = null;
    let b2 = null;
    for (const c of candidates(a1, 15)) {
      const f = fitSub(px, wt, s12, c.map(ex4));
      if (!b1 || f.err < b1.f.err) b1 = { c, f };
    }
    for (const c of candidates(a2, 15)) {
      const f = fitSub(px, wt, s22, c.map(ex4));
      if (!b2 || f.err < b2.f.err) b2 = { c, f };
    }
    if (!best || b1.f.err + b2.f.err < best.err)
      best = {
        err: b1.f.err + b2.f.err,
        flip,
        diff: 0,
        c1: b1.c,
        c2: b2.c,
        f1: b1.f,
        f2: b2.f
      };
    for (const c12 of candidates(a1, 31)) {
      const f1 = fitSub(px, wt, s12, c12.map(ex5));
      if (f1.err >= best.err) continue;
      const want = candidates(a2, 31);
      for (const w of want) {
        const c2 = w.map((v, ch) => Math.min(c12[ch] + 3, Math.max(c12[ch] - 4, v)));
        const f2 = fitSub(px, wt, s22, c2.map(ex5));
        if (f1.err + f2.err < best.err)
          best = { err: f1.err + f2.err, flip, diff: 1, c1: c12, c2, f1, f2 };
      }
    }
  }
  const b = best;
  let hi = 0;
  for (let ch = 0; ch < 3; ch++) {
    const byte = b.diff ? b.c1[ch] << 3 | b.c2[ch] - b.c1[ch] & 7 : b.c1[ch] << 4 | b.c2[ch];
    hi |= byte << 24 - 8 * ch;
  }
  hi |= b.f1.table << 5 | b.f2.table << 2 | b.diff << 1 | b.flip;
  let lo = 0;
  const [s1, s2] = SUBS[b.flip];
  s1.forEach((p, i) => {
    const m = b.f1.idx[i];
    lo |= m >> 1 << 16 + p | (m & 1) << p;
  });
  s2.forEach((p, i) => {
    const m = b.f2.idx[i];
    lo |= m >> 1 << 16 + p | (m & 1) << p;
  });
  writeU32(out, o, hi >>> 0);
  writeU32(out, o + 4, lo >>> 0);
}
function writeU32(out, o, v) {
  out[o] = v >>> 24;
  out[o + 1] = v >>> 16 & 255;
  out[o + 2] = v >>> 8 & 255;
  out[o + 3] = v & 255;
}
function writeAlpha(out, o, base, mul, tab, idx) {
  out[o] = base;
  out[o + 1] = mul << 4 | tab;
  let bits = 0, n = 0, k = o + 2;
  for (let p = 0; p < 16; p++) {
    bits = bits << 3 | idx[p];
    n += 3;
    while (n >= 8) {
      out[k++] = bits >> n - 8 & 255;
      n -= 8;
    }
  }
}
function encodeAlpha(a, out, o) {
  let mn = 255, mx = 0, onlyEnds = true;
  for (let p = 0; p < 16; p++) {
    const v = a[p];
    if (v < mn) mn = v;
    if (v > mx) mx = v;
    if (v !== 0 && v !== 255) onlyEnds = false;
  }
  if (mn === mx) {
    writeAlpha(out, o, mn, 1, 13, new Array(16).fill(4));
    return;
  }
  if (onlyEnds) {
    const idx = Array.from(a, (v) => v === 0 ? 3 : 7);
    writeAlpha(out, o, 128, 15, 0, idx);
    return;
  }
  let best = { err: Infinity, base: 0, mul: 1, tab: 0, idx: [] };
  for (let t = 0; t < 16; t++) {
    const tab = EAC_TABLES[t];
    const lo = Math.min(...tab), hiT = Math.max(...tab);
    for (let mul = 1; mul < 16; mul++) {
      const centre = Math.round((mn + mx) / 2 - (lo + hiT) * mul / 2);
      for (let s = -1; s <= 1; s++) {
        const base = Math.min(255, Math.max(0, centre + s));
        let err = 0;
        const idx = [];
        for (let p = 0; p < 16 && err < best.err; p++) {
          let pe = Infinity, pi = 0;
          for (let i = 0; i < 8; i++) {
            const d = a[p] - clamp255(base + tab[i] * mul);
            const e = d * d;
            if (e < pe) {
              pe = e;
              pi = i;
            }
          }
          err += pe;
          idx.push(pi);
        }
        if (err < best.err) best = { err, base, mul, tab: t, idx };
      }
    }
  }
  writeAlpha(out, o, best.base, best.mul, best.tab, best.idx);
}
function encodeEtc2Rgba(rgba, w, h) {
  if (w % 4 || h % 4) throw new Error(`etc2rgba needs a size in 4\xD74 blocks, not ${w}\xD7${h}`);
  const out = new Uint8Array(etc2Bytes(w, h));
  const px = new Float64Array(48);
  const wt = new Float64Array(16);
  const alpha = new Uint8Array(16);
  let o = 0;
  for (let by = 0; by < h; by += 4) {
    for (let bx = 0; bx < w; bx += 4) {
      let anyVisible = false;
      for (let p = 0; p < 16; p++) {
        const i = ((by + (p & 3)) * w + bx + (p >> 2)) * 4;
        px[p * 3] = rgba[i];
        px[p * 3 + 1] = rgba[i + 1];
        px[p * 3 + 2] = rgba[i + 2];
        alpha[p] = rgba[i + 3];
        wt[p] = rgba[i + 3] / 255 + 2e-3;
        if (rgba[i + 3] > 0) anyVisible = true;
      }
      encodeAlpha(alpha, out, o);
      if (anyVisible) encodeColour(px, wt, out, o + 8);
      o += 16;
    }
  }
  return out;
}

// .cache/idv7lol/packages/theme-compiler/src/preview.ts
var PREVIEW_MAX = 140;
var MOSAIC_MAX = 900;
var TILES = [20, 24, 32, 40, 48, 64, 96];
var SAMPLE = {
  "vehicle.speed": 112,
  "engine.rpm": 4300,
  "transmission.gear": "4",
  "transmission.mode": "S",
  "drive.mode": "COMFORT",
  "fuel.level": 62,
  "fuel.volume": 40,
  "vehicle.range": 410,
  "vehicle.odometer": 48213,
  "engine.oil.temp": 96,
  "engine.coolant.temp": 90,
  "engine.boost": 0.8,
  "environment.outside.temp": 18.5,
  "electrical.battery.voltage": 14.1,
  "fuel.consumption.average": 7.4
};
var r1 = (n) => Math.round(n);
function colour(c) {
  if (!c || c === "transparent") return null;
  if (isToken(c)) return c;
  try {
    const rgba = parseColor(c);
    return rgba.a === 0 ? null : toHex(rgba);
  } catch {
    return null;
  }
}
function fillColour(f) {
  if (!f) return null;
  return typeof f === "string" ? colour(f) : colour(f.stops[f.stops.length - 1].color);
}
function sample(b) {
  if (!b) return { value: null, frac: 0.6 };
  const def = getSignal(b.signal);
  const raw = SAMPLE[b.signal];
  if (typeof raw === "string") return { value: raw, frac: 0.6 };
  const unit = b.unit ?? def?.unit;
  const to = (v) => (def && unit && unit !== def.unit ? convert(v, def.unit, unit) : v) * b.scale + b.offset;
  const lo = b.min ?? (def && typeof def.min === "number" ? to(def.min) : 0);
  const hi = b.max ?? (def && typeof def.max === "number" ? to(def.max) : 100);
  const value = typeof raw === "number" ? to(raw) : lo + (hi - lo) * 0.6;
  const frac = hi === lo ? 0 : Math.min(1, Math.max(0, (value - lo) / (hi - lo)));
  return { value, frac };
}
function valueText(b, format) {
  const { value } = sample(b);
  if (value === null) return "";
  return typeof value === "string" ? value : formatNumber(value, format ?? "0");
}
var hex23 = (n) => (n < 16 ? "0" : "") + n.toString(16);
function mosaic(pic, x, y, w, h, tile) {
  const cols = Math.max(1, Math.round(w / tile));
  const rows = Math.max(1, Math.round(h / tile));
  if (pic.width < 1 || pic.height < 1 || pic.rgba.length < pic.width * pic.height * 4) return [];
  const cell = [];
  for (let r = 0; r < rows; r++) {
    const y0 = Math.floor(r * pic.height / rows);
    const y1 = Math.max(y0 + 1, Math.floor((r + 1) * pic.height / rows));
    for (let c = 0; c < cols; c++) {
      const x0 = Math.floor(c * pic.width / cols);
      const x1 = Math.max(x0 + 1, Math.floor((c + 1) * pic.width / cols));
      const sx = Math.max(1, Math.floor((x1 - x0) / 6));
      const sy = Math.max(1, Math.floor((y1 - y0) / 6));
      let pr = 0;
      let pg = 0;
      let pb = 0;
      let pa = 0;
      let n = 0;
      for (let py = y0; py < y1; py += sy)
        for (let px = x0; px < x1; px += sx) {
          const i = (py * pic.width + px) * 4;
          const a = pic.rgba[i + 3];
          pr += pic.rgba[i] * a;
          pg += pic.rgba[i + 1] * a;
          pb += pic.rgba[i + 2] * a;
          pa += a;
          n++;
        }
      const alpha = pa / n;
      if (alpha < 48) {
        cell.push(null);
        continue;
      }
      const q = (v) => Math.min(255, Math.round(v / pa / 8) * 8);
      const rgb = "#" + hex23(q(pr)) + hex23(q(pg)) + hex23(q(pb));
      cell.push(alpha >= 208 ? rgb : rgb + hex23(Math.round(alpha / 32) * 32));
    }
  }
  const tw = w / cols;
  const th = h / rows;
  const out = [];
  const used = new Uint8Array(cols * rows);
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const col = cell[r * cols + c];
      if (!col || used[r * cols + c]) continue;
      let c12 = c + 1;
      while (c12 < cols && cell[r * cols + c12] === col && !used[r * cols + c12]) c12++;
      const same = (rr) => {
        for (let k = c; k < c12; k++)
          if (cell[rr * cols + k] !== col || used[rr * cols + k]) return false;
        return true;
      };
      let rEnd = r + 1;
      while (rEnd < rows && same(rEnd)) rEnd++;
      for (let rr = r; rr < rEnd; rr++) for (let k = c; k < c12; k++) used[rr * cols + k] = 1;
      const px = r1(x + c * tw);
      const py = r1(y + r * th);
      out.push(["m", px, py, r1(x + c12 * tw) - px, r1(y + rEnd * th) - py, col]);
    }
  return out;
}
function themePreview(source, pictures) {
  let best = [];
  for (const tile of TILES) {
    best = sketch(source, pictures, tile);
    if (best.filter((p) => p[0] === "m").length <= MOSAIC_MAX) return best;
  }
  return best.filter((p) => p[0] !== "m");
}
function sketch(source, pictures, tile) {
  const theme = resolveTextStyles(source);
  const out = [];
  const W = theme.layout.width;
  const H = theme.layout.height;
  const hidden = /* @__PURE__ */ new Set();
  const text = (s, st, x, y, w, h, size = st.size) => {
    const c = colour(st.color);
    const str = (st.uppercase ? s.toUpperCase() : s).slice(0, 18);
    if (!c || !str.trim() || size < 14) return;
    const align = st.align === "center" ? 1 : st.align === "right" ? 2 : 0;
    const tx = align === 1 ? x + w / 2 : align === 2 ? x + w : x;
    const ty = st.baseline === "top" ? y + size * 0.5 : st.baseline === "bottom" ? y + h - size * 0.5 : y + h / 2;
    out.push(["t", str, r1(tx), r1(ty), r1(size), c, align, st.weight === "bold" ? 1 : 0]);
  };
  const ring = (cx, cy, r, width, start, sweep, c) => {
    if (!c || width <= 0 || r <= 0 || sweep === 0) return;
    const a = sweep < 0 ? start + sweep : start;
    out.push([
      "a",
      r1(cx),
      r1(cy),
      r1(Math.max(0, r - width)),
      r1(r),
      r1(a + 90),
      r1(a + Math.abs(sweep) + 90),
      c
    ]);
  };
  for (const f of flattenComponents(theme.components)) {
    const c = f.component;
    if (!c.visible || c.opacity < 0.25 || c.visibleWhen || f.parents.some((p) => hidden.has(p))) {
      hidden.add(c.id);
      continue;
    }
    const x = f.absX;
    const y = f.absY;
    const w = c.width;
    const h = c.height;
    const cx = x + w / 2;
    const cy = y + h / 2;
    switch (c.type) {
      case "rect": {
        const fill = fillColour(c.props.fill);
        const radius = Math.min(c.props.radius, w / 2, h / 2);
        if (fill) out.push(["r", r1(x), r1(y), r1(w), r1(h), r1(radius), fill]);
        const s = c.props.stroke;
        const sc = s && s.width > 0 ? colour(s.color) : null;
        if (s && sc) out.push(["o", r1(x), r1(y), r1(w), r1(h), r1(radius), r1(s.width), sc]);
        break;
      }
      case "ellipse": {
        const r = Math.min(w, h) / 2;
        const fill = fillColour(c.props.fill);
        if (fill) out.push(["c", r1(cx), r1(cy), r1(r), fill]);
        const s = c.props.stroke;
        if (s) ring(cx, cy, r, s.width, 0, 360, colour(s.color));
        break;
      }
      case "line": {
        const sc = colour(c.props.stroke.color);
        if (!sc || c.props.stroke.width <= 0) break;
        const d = c.props.direction;
        const pts = d === "vertical" ? [cx, y, cx, y + h] : d === "diagonal" ? [x, y, x + w, y + h] : d === "diagonal-flip" ? [x, y + h, x + w, y] : [x, cy, x + w, cy];
        out.push([
          "l",
          r1(pts[0]),
          r1(pts[1]),
          r1(pts[2]),
          r1(pts[3]),
          r1(c.props.stroke.width),
          sc
        ]);
        break;
      }
      case "arc":
        ring(
          cx,
          cy,
          Math.min(w, h) / 2,
          c.props.stroke.width,
          c.props.startAngle,
          c.props.sweepAngle,
          colour(c.props.stroke.color)
        );
        break;
      case "text": {
        const p = c.props;
        const v = valueText(c.binding, p.format);
        const s = c.binding ? p.text.includes("{value}") ? p.text.replace(/\{value\}/g, v).replace(/\{unit\}/g, "") : p.text + v : p.text;
        if (!p.wrap) text(s.trim(), p.style, x, y, w, h);
        break;
      }
      case "image": {
        const pic = pictures?.[c.id];
        if (pic && !c.rotation && w >= tile && h >= tile)
          out.push(...mosaic(pic, x, y, w, h, tile));
        else if (!pic && w * h > W * H * 0.5)
          out.push(["r", r1(x), r1(y), r1(w), r1(h), 0, "$surface"]);
        break;
      }
      case "gauge.arc": {
        const p = c.props;
        const r = Math.min(w, h) / 2;
        const { frac } = sample(c.binding);
        if (p.track.show)
          ring(cx, cy, r, p.track.width, p.startAngle, p.sweepAngle, colour(p.track.color));
        if (p.fill.show)
          ring(
            cx,
            cy,
            r,
            p.fill.width,
            p.startAngle,
            p.sweepAngle * frac,
            fillColour(p.fill.color)
          );
        if (p.needle.show) {
          const a = (p.startAngle + p.sweepAngle * frac) * Math.PI / 180;
          const nc = colour(p.needle.color);
          const len = r * p.needle.length;
          if (nc)
            out.push([
              "l",
              r1(cx),
              r1(cy),
              r1(cx + Math.cos(a) * len),
              r1(cy + Math.sin(a) * len),
              r1(Math.max(3, p.needle.width)),
              nc
            ]);
        }
        if (p.valueText.show) {
          const size = p.valueText.style.size;
          text(
            valueText(c.binding, p.valueText.format),
            { ...p.valueText.style, align: "center", baseline: "middle" },
            cx + p.valueText.offsetX - size * 2,
            cy + p.valueText.offsetY - size / 2,
            size * 4,
            size
          );
        }
        break;
      }
      case "gauge.bar": {
        const p = c.props;
        const { frac } = sample(c.binding);
        const tc = p.track.show ? colour(p.track.color) : null;
        const tr = Math.min(p.track.radius, w / 2, h / 2);
        if (tc) out.push(["r", r1(x), r1(y), r1(w), r1(h), r1(tr), tc]);
        const fc = fillColour(p.fill.color);
        if (fc && frac > 0) {
          const horizontal = p.orientation === "horizontal";
          const fw = horizontal ? w * frac : w;
          const fh = horizontal ? h : h * frac;
          const fromStart = horizontal ? p.direction === "forward" : p.direction !== "forward";
          const fx = horizontal && !fromStart ? x + w - fw : x;
          const fy = !horizontal && !fromStart ? y + h - fh : y;
          out.push(["r", r1(fx), r1(fy), r1(fw), r1(fh), r1(Math.min(tr, fw / 2, fh / 2)), fc]);
        }
        break;
      }
      case "value.digital": {
        const p = c.props;
        const bg = fillColour(p.background);
        if (bg) out.push(["r", r1(x), r1(y), r1(w), r1(h), r1(p.radius), bg]);
        text(valueText(c.binding, p.format), p.valueStyle, x, y, w, h);
        break;
      }
      case "indicator.gear":
        text(valueText(c.binding, void 0) || "D", c.props.style, x, y, w, h);
        break;
      case "clock":
        text("10:08", c.props.style, x, y, w, h);
        break;
      case "indicator.shiftlights": {
        const p = c.props;
        const n = p.count;
        const size = Math.min(h, (w - p.gap * (n - 1)) / n);
        if (size < 4) break;
        const lit = Math.round(n * 0.6);
        const off = colour(p.offColor);
        for (let i = 0; i < n; i++) {
          const on = p.symmetric ? Math.min(i, n - 1 - i) < Math.ceil(lit / 2) : i < lit;
          const lc = on ? colour(p.colors[Math.min(i, p.colors.length - 1)]) : off;
          if (lc) out.push(["c", r1(x + size / 2 + i * (size + p.gap)), r1(cy), r1(size / 2), lc]);
        }
        break;
      }
      default:
        break;
    }
  }
  return trim(out);
}
function weight(p) {
  switch (p[0]) {
    case "r":
    case "o":
    case "m":
      return p[3] * p[4];
    case "c":
      return p[3] * p[3] * 3;
    case "a":
      return p[4] * p[4] * 3;
    case "l":
      return Math.hypot(p[3] - p[1], p[4] - p[2]) * p[5] * 4;
    case "t":
      return p[4] * p[4] * p[1].length * 4;
  }
}
function trim(prims) {
  if (prims.filter((p) => p[0] !== "m").length <= PREVIEW_MAX) return prims;
  const keep = new Set(
    prims.map((p, i) => ({ i, w: weight(p) })).filter((e) => prims[e.i][0] !== "m").sort((a, b) => b.w - a.w).slice(0, PREVIEW_MAX).map((e) => e.i)
  );
  return prims.filter((p, i) => p[0] === "m" || keep.has(i));
}

// .cache/idv7lol/packages/theme-compiler/src/compile.ts
var COMPILER_VERSION = "0.1.0";
function compileTheme(doc, opts = {}) {
  const report = validateTheme(doc);
  if (!report.theme || !report.ok && !opts.force) return { report, files: [] };
  const theme = report.theme;
  const build = buildPieces(theme);
  const display = getDisplayProfile(theme.target.display);
  const codeP = codeOf("P");
  for (const p of build.pieces) if (p.shader === "telltale") p.statics["u_code_p"] = [codeP];
  const fontFamilies = /* @__PURE__ */ new Set();
  for (const p of build.pieces) if (p.usesFont) fontFamilies.add(fontFamilyOf(theme, p));
  const usedShaders = {};
  for (const p of build.pieces) usedShaders[p.shader] = SHADERS[p.shader];
  if (build.images.some((i) => i.sprite)) usedShaders["sprite"] = SHADERS.sprite;
  const signals = new Set(collectSignals(theme.components));
  signals.add("drive.mode");
  const warnings = [
    ...report.warnings,
    ...build.findings.filter((f) => f.severity === "warning")
  ];
  const compiled = {
    format: 1,
    id: theme.id,
    name: theme.name,
    version: theme.version,
    author: theme.author,
    description: theme.description,
    compiledWith: `idv7lol theme-compiler ${COMPILER_VERSION}`,
    compiledAt: (opts.now ?? (() => /* @__PURE__ */ new Date()))().toISOString(),
    target: {
      display: theme.target.display,
      renderTarget: display?.renderTarget ?? "panel",
      width: theme.layout.width,
      height: theme.layout.height
    },
    vehicleProfile: theme.vehicleProfile,
    palettes: Object.fromEntries(
      Object.entries(theme.palettes).map(([id, p]) => [
        id,
        { name: p.name, colors: { ...p.colors } }
      ])
    ),
    paletteSelection: theme.palette,
    background: typeof theme.layout.background === "string" ? theme.layout.background : theme.layout.background.stops[0].color,
    fonts: [...fontFamilies],
    shaders: usedShaders,
    pieces: build.pieces,
    images: build.images,
    ...build.alerts.length ? { alerts: build.alerts } : {},
    signals: [...signals].sort(),
    layers: build.pieces.length + build.images.length,
    preview: themePreview(theme),
    warnings
  };
  const files = [];
  for (const fam of fontFamilies) {
    const f = opts.fonts?.[fam];
    if (f) {
      files.push({ path: `fonts/${fam}.r8`, data: f.pixels });
      files.push({ path: `fonts/${fam}.json`, data: JSON.stringify(f.metrics) });
    } else {
      report.infos.push({
        severity: "info",
        code: "bundle.font-missing",
        message: `No baked atlas for font family "${fam}" was supplied; the bundle needs fonts/${fam}.r8 and .json.`
      });
    }
  }
  const palette = theme.palettes[theme.palette.default];
  const pictures = {};
  for (const ref of build.assetRefs) {
    const img = opts.images?.[ref.asset];
    const entry = compiled.images.find((i) => i.key === ref.key);
    const component = findComponent(theme.components, ref.componentId);
    if (!entry) continue;
    if (!img || component?.type !== "image") {
      report.infos.push({
        severity: "info",
        code: "bundle.image-missing",
        message: `Image asset "${ref.asset}" was not decoded; the bundle needs ${entry.file}.`
      });
      continue;
    }
    const source = {
      width: img.width,
      height: img.height,
      data: new Uint8ClampedArray(
        img.rgba.buffer,
        img.rgba.byteOffset,
        img.rgba.byteLength
      )
    };
    const resolve = (c) => palette ? resolveColor(c, palette) : c;
    const anim = theme.assets[ref.asset]?.animation;
    if (anim && entry.sprite) {
      const { columns, cellW, cellH, frames } = entry.sprite;
      const atlas = createRaster(entry.iw, entry.ih);
      for (let i = 0; i < frames; i++) {
        const cell = fitRaster(
          applyImageEdits(frameRaster(source, anim, i), component.props.edits, resolve),
          cellW,
          cellH,
          component.props.fit
        );
        if (i === 0) pictures[ref.componentId] = { width: cellW, height: cellH, rgba: cell.data };
        const ox = i % columns * cellW;
        const oy = Math.floor(i / columns) * cellH;
        for (let y = 0; y < cellH; y++)
          atlas.data.set(
            cell.data.subarray(y * cellW * 4, (y + 1) * cellW * 4),
            ((y + oy) * entry.iw + ox) * 4
          );
      }
      const rgba = new Uint8Array(atlas.data.buffer);
      files.push({
        path: entry.file,
        data: entry.format === "etc2rgba" ? etc2Cached(rgba, entry.iw, entry.ih) : rgba
      });
      continue;
    }
    const edited = applyImageEdits(
      source,
      component.props.edits,
      (c) => palette ? resolveColor(c, palette) : c
    );
    const baked = fitRaster(edited, entry.iw, entry.ih, component.props.fit);
    pictures[ref.componentId] = { width: entry.iw, height: entry.ih, rgba: baked.data };
    files.push({
      path: entry.file,
      data: new Uint8Array(
        baked.data.buffer,
        baked.data.byteOffset,
        baked.data.byteLength
      )
    });
  }
  for (const ref of build.textureRefs) {
    const img = opts.images?.[ref.asset];
    if (!img) {
      report.infos.push({
        severity: "info",
        code: "bundle.image-missing",
        message: `Image asset "${ref.asset}" was not decoded; the bundle needs ${ref.file}.`
      });
      continue;
    }
    const source = {
      width: img.width,
      height: img.height,
      data: new Uint8ClampedArray(
        img.rgba.buffer,
        img.rgba.byteOffset,
        img.rgba.byteLength
      )
    };
    const fitted = fitRaster(source, ref.w, ref.h, ref.mask ? "contain" : "stretch");
    const rgba = new Uint8Array(
      fitted.data.buffer,
      fitted.data.byteOffset,
      fitted.data.byteLength
    );
    files.push({ path: ref.file, data: ref.mask ? maskOf(rgba) : new Uint8Array(rgba) });
  }
  const units = {};
  for (const group of UNIT_GROUPS) {
    const choice = group === "speed" ? { speed: "mph" } : group === "temperature" ? { temperature: "fahrenheit" } : { pressure: "psi" };
    const other = convertThemeUnits(theme, choice);
    if (!other.changed.length) continue;
    const swapped = unitPieces(build.pieces, buildPieces(other.theme).pieces, codeP);
    if (swapped === null)
      warnings.push({
        severity: "warning",
        code: "units." + group,
        message: `The theme could not be prepared in other ${group} units; the car shows it as drawn.`
      });
    else {
      for (const done of Object.values(units))
        for (const key of Object.keys(swapped))
          if (done && key in done) {
            delete swapped[key];
            warnings.push({
              severity: "warning",
              code: "units.mixed",
              message: `"${key}" shows values of more than one kind of unit; it follows only the first when the driver changes units.`
            });
          }
      if (Object.keys(swapped).length) units[group] = swapped;
    }
  }
  if (Object.keys(units).length) compiled.units = units;
  const raw = parseTheme(doc);
  if (raw.ok && raw.theme.options.length) {
    const opts2 = compileOptions(raw.theme, build, codeP);
    compiled.options = opts2.options;
    compiled.signals = [.../* @__PURE__ */ new Set([...compiled.signals, ...opts2.signals])].sort();
  }
  if (Object.keys(pictures).length) {
    const sketch2 = themePreview(theme, pictures);
    if (sketch2.some((p) => p[0] === "m")) compiled.sketch = sketch2;
  }
  files.unshift({ path: "theme.json", data: JSON.stringify(compiled, null, 2) });
  return { report, compiled, files };
}
function unitPieces(base, other, codeP) {
  if (base.length !== other.length) return null;
  for (const p of other) if (p.shader === "telltale") p.statics["u_code_p"] = [codeP];
  const out = {};
  const seen = /* @__PURE__ */ new Set();
  for (let i = 0; i < base.length; i++) {
    const a = base[i];
    const b = other[i];
    if (a.key !== b.key || a.componentId !== b.componentId || a.shader !== b.shader) return null;
    if (seen.has(a.key)) return null;
    seen.add(a.key);
    if (JSON.stringify(a.texture ?? null) !== JSON.stringify(b.texture ?? null)) return null;
    if (JSON.stringify(a) !== JSON.stringify(b)) out[a.key] = b;
  }
  return out;
}
function fontFamilyOf(theme, _piece) {
  const fonts = theme.fonts;
  const first = Object.values(fonts)[0];
  return (fonts["default"] ?? first)?.family ?? "sans";
}
var etc2Cache = /* @__PURE__ */ new Map();
function etc2Cached(rgba, w, h) {
  let a = 2166136261, b = 16777619;
  const words = new Uint32Array(rgba.buffer, rgba.byteOffset, rgba.byteLength >> 2);
  for (let i = 0; i < words.length; i++) {
    a = Math.imul(a ^ words[i], 16777619);
    b = Math.imul(b ^ words[i], 1540483477) ^ b >>> 15;
  }
  const key = `${w}x${h}:${(a >>> 0).toString(16)}:${(b >>> 0).toString(16)}`;
  let out = etc2Cache.get(key);
  if (!out) {
    out = encodeEtc2Rgba(rgba, w, h);
    etc2Cache.set(key, out);
    if (etc2Cache.size > 8) etc2Cache.delete(etc2Cache.keys().next().value);
  }
  return out;
}

// .cache/idv7lol/packages/theme-compiler/src/package.ts
var PACKAGE_FORMAT = 1;
var PACKAGE_EXTENSION = ".idv7pkg";
var PACKAGE_MIN_APP_VERSION = "0.2.0";
var MAP_MIN_APP_VERSION = "0.2.21";
function toBase64(bytes) {
  const B = globalThis.Buffer;
  if (B) return B.from(bytes).toString("base64");
  let s = "";
  for (let i = 0; i < bytes.length; i += 32768)
    s += String.fromCharCode(...bytes.subarray(i, i + 32768));
  return btoa(s);
}
function buildThemePackage(result, opts = {}) {
  const compiled = result.compiled;
  if (!compiled) throw new Error("The theme did not compile.");
  const { shaders: _shaders, ...theme } = compiled;
  const images = {};
  for (const img of compiled.images) {
    const file2 = result.files.find((f) => f.path === img.file);
    if (!file2 || typeof file2.data === "string")
      throw new Error(`Image layer ${img.key} has no pixels.`);
    images[img.file] = toBase64(file2.data);
  }
  for (const piece of compiled.pieces) {
    if (!piece.texture) continue;
    const file2 = result.files.find((f) => f.path === piece.texture.file);
    if (!file2 || typeof file2.data === "string")
      throw new Error(`Layer ${piece.key} has no picture.`);
    images[piece.texture.file] = toBase64(file2.data);
  }
  return {
    idv7pkg: PACKAGE_FORMAT,
    id: compiled.id,
    name: compiled.name,
    author: compiled.author,
    version: compiled.version,
    minAppVersion: compiled.pieces.some((p) => p.shader === "map") ? MAP_MIN_APP_VERSION : PACKAGE_MIN_APP_VERSION,
    createdAt: (opts.now ?? (() => /* @__PURE__ */ new Date()))().toISOString(),
    theme,
    images
  };
}
function packageFileName(id) {
  return `${id.replace(/[^a-z0-9-]/gi, "-").toLowerCase()}${PACKAGE_EXTENSION}`;
}
function encodeThemePackage(pkg) {
  return new TextEncoder().encode(JSON.stringify(pkg));
}

// tools/compiler/pack.js
var MOST = 12;
function brief(list) {
  return (list || []).slice(0, MOST).map((f) => ({
    code: String(f.code || ""),
    message: String(f.message || ""),
    where: String(f.componentId || f.path || "")
  }));
}
function refused(code, message) {
  return { ok: false, errors: [{ code, message, where: "" }], warnings: [] };
}
async function pack(text, decode3, opts) {
  const now = opts && opts.now;
  let doc;
  try {
    doc = JSON.parse(text);
  } catch (e) {
    return refused("file.json", "This is not a theme file from idv7lol Studio.");
  }
  if (!doc || typeof doc !== "object" || Array.isArray(doc))
    return refused("file.json", "This is not a theme file from idv7lol Studio.");
  if (doc.idv7pkg !== void 0) return refused("file.package", "This is a compiled theme already.");
  const images = {};
  const unread = [];
  const parsed = parseTheme(doc);
  if (parsed.ok) {
    const assets = parsed.theme.assets;
    for (const id of Object.keys(assets)) {
      const data = assets[id].data;
      if (!data) {
        unread.push(id + " (not inside the file)");
        continue;
      }
      try {
        images[id] = await decode3(data, id);
      } catch (e) {
        unread.push(id);
      }
    }
  }
  const result = compileTheme(doc, now ? { images, now } : { images });
  if (!result.compiled)
    return { ok: false, errors: brief(result.report.errors), warnings: brief(result.report.warnings) };
  let pkg;
  try {
    pkg = buildThemePackage(result, now ? { now } : {});
  } catch (e) {
    return refused(
      "file.picture",
      String(e && e.message || e) + (unread.length ? " Pictures that could not be read: " + unread.slice(0, 6).join(", ") + "." : "")
    );
  }
  return {
    ok: true,
    id: pkg.id,
    name: pkg.name,
    fileName: packageFileName(pkg.id),
    json: encodeThemePackage(pkg),
    layers: result.compiled.layers,
    warnings: brief(result.compiled.warnings),
    errors: []
  };
}

// tools/compiler/cli.js
function decodePicture(url2) {
  if (typeof url2 !== "string" || url2.indexOf("data:image/png;base64,") !== 0)
    return Promise.reject(new Error("not a picture inside the file"));
  return Promise.resolve(decodePng(new Uint8Array(Buffer.from(url2.slice(url2.indexOf(",") + 1), "base64"))));
}
function show(label, list) {
  for (const f of list) console.log("  " + label + (f.where ? " [" + f.where + "]" : "") + " " + f.code + ": " + f.message);
}
async function compileFile(file2, opts) {
  const packed = await pack((0, import_node_fs.readFileSync)(file2, "utf8"), decodePicture, opts);
  if (!packed.ok) return packed;
  return Object.assign({}, packed, { bytes: (0, import_node_zlib2.gzipSync)(Buffer.from(packed.json), { level: 9 }) });
}
async function main(argv) {
  const at = argv.indexOf("--out");
  const out = at >= 0 ? argv[at + 1] : "";
  const files = argv.filter((a, i) => a !== "--out" && (at < 0 || i !== at + 1));
  if (!out || !files.length) {
    console.log("usage: node tools/compile-theme.cjs <theme.idv7theme> [more ...] --out <folder>");
    return 2;
  }
  (0, import_node_fs.mkdirSync)(out, { recursive: true });
  let failed = 0;
  for (const file2 of files) {
    const r = await compileFile(file2);
    if (!r.ok) {
      failed += 1;
      console.log("NOT COMPILED " + file2);
      show("error  ", r.errors);
      show("warning", r.warnings);
      continue;
    }
    const target = (0, import_node_path.join)(out, r.fileName);
    (0, import_node_fs.writeFileSync)(target, r.bytes);
    console.log("OK " + r.name + " -> " + target + "  (" + r.layers + " layers, " + r.bytes.length + " bytes, " + r.warnings.length + " warnings)");
    show("warning", r.warnings);
  }
  return failed ? 1 : 0;
}
if (require.main === module) main(process.argv.slice(2)).then((code) => {
  process.exitCode = code;
}, (e) => {
  console.error(e);
  process.exitCode = 1;
});
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  compileFile,
  decodePicture
});
