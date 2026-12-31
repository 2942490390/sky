/**
 * @file 偏移缓存存储参数配置。
 * @description 本地存储 key 与配置 hash 算法参数。
 */

/** 偏移配置本地存储参数。 */
export const OFFSETS_STORE_CONFIG = Object.freeze({
  storageKey: 'sky_offsets_config',
  hashKey: 'sky_offsets_hash',
  fnvOffset: 0x811c9dc5,
  fnvPrime: 0x01000193,
  emptyHash: '0',
  initialCache: null,
  minChainLength: 2,
  logPrefix: '[offsetsStore]'
})
