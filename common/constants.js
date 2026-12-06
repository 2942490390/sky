// common/constants.js
// 业务功能全局常量管理配置中心
// 说明：由于游戏版本迭代，内存偏移、特征码等容易变化，统一在此处维护。

export const WARP_CONST = Object.freeze({
    // 任意门：地图ID相对 rwdz 的固定偏移量（兜底使用）
    AD_MAPID_FIXED_OFFSET: 25004,
    // 任意门：从 rwdz 向后扫描的最大范围 (1MB)
    AD_MAPID_SCAN_MAX_BYTES: 1 << 20,
    // 任意门：字符串偏移及标志位
    AD_STR_OFFSET: 0x2C,
    AD_FLAG1_OFFSET: 18420,
    AD_FLAG2_OFFSET: 0x60,
    AD_FLAG1_VALUE: 80,
    AD_FLAG2_VALUE: -1,
    AD_STR_CLEAR_LEN: 24,
    AD_STR_MAX_LEN: 31
})

export const ENERGY_SHIELD_CONST = Object.freeze({
    // 能量盾：多人步长 (0x2C850)
    NLD_PLAYER_STEP: 0x2C850, 
    // 能量盾：能量盾偏移
    NLD_OFFSET_MAIN: 0xE8,
    // 能量盾：他人视角炸盾偏移
    NLD_OFFSET_OTHER: 0x120,
    // 能量盾：自身视角炸盾偏移
    NLD_OFFSET_SELF: 276, // 0x114
    // 能量盾：刷新间隔
    NLD_INTERVAL_MAIN: 200,
    NLD_INTERVAL_OTHER: 1,
    NLD_INTERVAL_SELF: 500,
    // 能量盾：人数上限
    NLD_PLAYER_COUNT: 8
})

export const BURN_BLOOM_CONST = Object.freeze({
    // 自燃 / 炸花
    SLICE_PER_LOOP: 4,
    LOOP_DELAY: 10,
    BURN_MAX: 512,
    BURN_STEP: 464,
    BLOOM_MAX: 512,
    BLOOM_STEP: 8,
    // 隐藏蜡烛
    CANDLE_STEP: 0x80,
    CANDLE_TOTAL: 320,
    CANDLE_BATCH_SIZE: 8
})

export const WING_CONST = Object.freeze({
    // 大跳 / 一飞冲天 扫描区间
    SCAN_LO: '0x100000000',
    SCAN_HI: '0x1600000000',
    NEAR_RANGE: '0x100',
    // 大跳锚点
    BIG_JUMP_ANCHOR_OFFSET: 20,
    BIG_JUMP_ANCHOR_F32: 1.275,
    BIG_JUMP_FLOAT_EPS: 0.001
})

export const COORD_CONST = Object.freeze({
    // 坐标特征码
    FEATURE_VALUE: '-1061397986',
    CHECK_35: 35,
    // 坐标缓存偏移
    FLAG_OFFSET: 148,
    KEY35_OFFSET: -40,
    // 搜索范围
    SEARCH_FROM: '0x130000000',
    SEARCH_TO: '0x170000000'
})
