import { $ } from './ui.js'
import { zones } from './content.js'
const colors = {
  战斗: '#ffb292',
  拾取: '#87ecad',
  图鉴: '#ffe493',
  驿路: '#99d7ff',
  见闻: '#efdfaf',
  手记: '#fcd280',
}
const travel = {
  village: '小满说，村西的驿车通往八个地方。打开地图就可以叫车。',
  field: '桃花下飘着细粉。别揉眼睛，有些花瓣会自己转弯。',
  woods: '石灯旁刻着一大一小两排脚印，顺着它们走，林子里有三盏灯。',
  mine: '矿车底下露出一截铜线，拉一下，大半座山都听得见。',
  ridge: '石柱上密密麻麻刻满了短线。最后一行，少了一道。',
  vale: '禾叔的旧谷仓旁爬满了蜥蜴。有只蜥蜴的背上粘着纸角。',
  shore: '小螃蟹挥着螯。它刚夹碎一块印着渡船的红蜡。',
  lake: '雪地里有一行兔脚印。尽头那团白，露出纸船的尖角。',
}
export function logLine(kind, line) {
  const feed = $('feed')
  if (!feed) return
  const el = document.createElement('div')
  el.style.color = colors[kind] || colors.见闻
  el.textContent = '【' + kind + '】 ' + line
  el.dataset.group = ['战斗', '拾取'].includes(kind) ? 'hunt' : 'tales'
  feed.append(el)
  if (feed.childElementCount > 65) feed.firstElementChild.remove()
  feed.scrollTop = feed.scrollHeight
}
export function travelLine(id) {
  logLine('驿路', zones[id].name + '　' + zones[id].sub)
  logLine('见闻', travel[id])
}
export function filterLog(group) {
  const feed = $('feed')
  feed.dataset.group = group
  for (const el of document.querySelectorAll('#channels button'))
    el.classList.toggle('chosen', el.dataset.action === 'feed-' + group)
  feed.scrollTop = feed.scrollHeight
}
