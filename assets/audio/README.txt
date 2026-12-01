背景音乐放这个文件夹。

现在的曲目（打开网站时随机播一首，不会连续两次同一首）：
- bgm.mp3               主角 · 马里奥
- bgm-landscapes.mp3    Landscapes · [.que]

加新歌：
1. 导成 mp3（128-192 kbps 即可），放进本文件夹
2. 打开 assets/js/main.js，找到 BGM_TRACKS，照格式加一行：
   { src: 'assets/audio/你的文件名.mp3', title: '歌名 · 歌手' }
3. 同时在 index.html 的 <audio id="bgm"> 里加一个 <source>（给禁用 JS 的情况兜底）

注意：
- 只支持浏览器能播的格式：mp3 / m4a / ogg
- QQ 音乐的 .mflac / .qmc 是加密格式，浏览器播不了，请先导出成普通 mp3
- 单个文件建议 3-6 MB（128-192 kbps 足够），太大加载会慢
