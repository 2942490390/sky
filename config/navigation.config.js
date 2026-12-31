/**
 * @file 页面布局与导航参数配置。
 * @description 包含导航项、主页轮播/缩放范围、带人页入口和娱乐页分组入口。
 */

/** 左侧导航项。 */
export const NAV_ITEMS = Object.freeze([
  { icon: 'fa-solid fa-house', label: '主页' },
  { icon: 'fa-solid fa-circle-dot', label: '原地' },
  { icon: 'fa-solid fa-screwdriver-wrench', label: '实用' },
  { icon: 'fa-solid fa-face-laugh-beam', label: '娱乐' },
  { icon: 'fa-solid fa-paper-plane', label: '传送' },
  { icon: 'fa-solid fa-people-group', label: '带人' },
  { icon: 'fa-solid fa-file-powerpoint', label: '指针' },
  { icon: 'fa-solid fa-gear', label: '设置' }
])

/** 主页配置。 */
export const HOME_CONFIG = Object.freeze({
  carouselImages: Object.freeze([
    '/static/1.png',
    '/static/2.png',
    '/static/3.png',
    '/static/4.png',
    '/static/5.png'
  ]),
  scaleSliderMin: 60,
  scaleSliderMax: 100,
  scaleSliderDefault: 80,
  scaleSliderBlockSize: 14,
  progressMax: 100,
  activeColor: '#FFD966',
  waitingText: '等待开始',
  remainingSuffix: '个',
  labels: Object.freeze({
    progress: '任务进度',
    scale: '面板缩放'
  })
})

/** 带人页入口配置。 */
export const TEAM_TASKS = Object.freeze([
  { action: 'drpt', icon: 'fa-solid fa-people-arrows', label: '带人跑图' },
  { action: 'drcs', icon: 'fa-solid fa-location-dot', label: '带人传送' },
  { action: 'drny', icon: 'fa-solid fa-feather', label: '带人拿翼' },
  { action: 'drxj', icon: 'fa-solid fa-fire', label: '带人献祭' }
])

/** 娱乐页分组入口。 */
export const YULE_GROUPS = Object.freeze({
  role: { name: '角色相关', icon: 'fa-solid fa-user' },
  engine: { name: '引擎相关', icon: 'fa-solid fa-gear' },
  ability: { name: '能力相关', icon: 'fa-solid fa-wand-magic-sparkles' }
})

/** 页面容器参数。 */
export const PAGE_CONTAINER_CONFIG = Object.freeze({
  homeKey: 'home',
  otherPageKeys: Object.freeze(['yuandi', 'shiyong', 'yule', 'chuansong', 'dairen', 'pointer', 'settings'])
})
