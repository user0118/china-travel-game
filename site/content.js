// 网页的文字都在这里：L(中文, 英文)。核查题、服务卡、旅伴台词在 data.js（由 tools/build_site.py 从游戏数据生成）
const L = (zh, en) => ({ zh, en });
const PLAY = 'https://user0118.github.io/china-travel-game/';
const REPO = 'https://github.com/user0118/china-travel-game';

const UI = {
  brand: L('年好！', 'Nian Hao!'), play: L('开始游戏', 'Play'), film: L('看宣传片', 'Watch the film'), search: L('搜索', 'Search'), menu: L('菜单', 'Menu'), skip: L('跳到正文', 'Skip to content'),
  tag: L('刷到的春节，和真的春节，一样吗？来走一趟就知道。', 'Is Spring Festival really like the posts say? Come and walk through it.'),
  down: L('往下滚，走进这条街', 'Scroll to walk down this street'), yes: L('对', 'True'), no: L('错', 'False'), right: L('你猜对了！', 'You got it!'), wrong: L('没猜中。', 'Not quite.'),
  src: L('出处', 'Source'), checked: L('核对日期', 'Checked'), folk: L('民间说法', 'Folk saying'), next: L('继续往下走', 'Keep walking'),
  ph: L('找一个说法、一座城、一张卡……', 'Find a claim, a city, a card…'), none: L('没有找到。换个短一点的词试试，比如「现金」「火车」。', 'Nothing found. Try a shorter word, like "cash" or "train".'), close: L('关闭', 'Close'), more: L('打开', 'Open')
};

// 首页：走过的五个画面。claim = data.js 里的题号
const WALK = [
  { img: 'title' },
  { img: 'shanghai', id: 'shanghai', name: L('上海', 'Shanghai'), claim: 'sh-q2', face: 'surprised' },
  { img: 'beijing', id: 'beijing', name: L('北京', 'Beijing'), claim: 'bj-q1', face: 'smile' },
  { img: 'chengdu', id: 'chengdu', name: L('成都', 'Chengdu'), claim: 'cd-q4', face: 'wink' },
  { img: 'chaoshan', id: 'chaoshan', name: L('潮汕', 'Chaoshan'), claim: 'cs-q1', face: 'worried' }
];

const HOME = {
  table: L('走到最后，朋友都在圆桌边等你', 'At the end of the road, your friends are waiting at a round table'),
  tableP: L('八位旅伴来自八个 G20 国家。路上帮过他们，大年初一他们就会来，各带一个点子，和你一起商量下一个春节。点一下，听他们说。', 'Eight travel friends come from eight G20 countries. Help them on the way, and on New Year\'s Day they come back with ideas for the next Spring Festival. Tap one to listen.'),
  fair: L('逛累了，就去庙会玩一局', 'Tired of walking? Play a round at the fair'),
  fairP: L('五个小游戏，对应五枚印章。集齐以后，咩咩会换上新年装。', 'Five mini-games, five stamps. Collect them all and Mimi gets a New Year outfit.'),
  games: [
    ['nian', L('打年兽', 'Chase away Nian'), L('有的怕光，有的怕吵。看清楚它怕什么，再选灯笼、锣或者春联。三种难度。', 'Some fear light, some fear noise. Look first, then pick the lantern, the gong or the couplet. Three levels.')],
    ['lantern', L('猜灯谜', 'Lantern riddles'), L('灯笼上挂着年俗、字谜和冷知识，答对一盏亮一盏。', 'Customs, character riddles and fun facts hang from the lanterns.')],
    ['yingge', L('英歌节奏', 'Yingge drums'), L('跟着鼓点敲英歌槌，一场比一场快。', 'Hit the sticks on the beat. Each set is faster than the last.')],
    ['mahjong', L('麻将接龙', 'Mahjong match'), L('找出一样的两张牌。每一局开局都保证有解。', 'Match pairs of tiles. Every table can be solved from the start.')]
  ],
  check: L('每个答案，都查得到出处', 'Every answer has a source'),
  checkP: L('游戏里的说法来自真实的网络讨论，答案由组员逐条核对，写明出处和核对日期。', 'The claims come from real online discussion. Our team checked each answer and wrote down the source and the date.'),
  nums: [[34, L('条说法，逐条核对', 'claims checked')], ['6,646', L('条视频评论', 'video comments')], [5, L('位留学生受访', 'students interviewed')], [4, L('座城市', 'cities')]],
  numNote: L('评论来自 2023 到 2026 年的 131 条 YouTube 春节旅行视频，只代表留言的人，不代表所有来中国的游客。', 'Comments are from 131 YouTube videos about Spring Festival travel, 2023 to 2026. They speak for the people who wrote them, not for all visitors.'),
  film: L('54 秒，看完这趟旅程', 'The whole trip in 54 seconds'), filmP: L('从刷到中国，到走进中国。画面都来自游戏。', 'From scrolling China to experiencing China. Every scene is from the game.'),
  end: L('从刷到中国，到走进中国', 'From scrolling China to experiencing China'), endP: L('打开网页就能玩，电脑、手机都可以，不用下载。', 'Plays in your browser, on a computer or a phone. Nothing to download.')
};

const shot = (img, h, p) => ({ img, h, p });
// 内页。cat = 一级页面；二级页面挂在它下面
const PAGES = {
  game: { img: 'fair', nav: 1, title: L('游戏介绍', 'The game'), intro: L('一个外国人刷到很多关于中国春节的帖子，不知道哪些是真的，就自己来中国过年。小羊咩咩带他走过四座城，一路核查，一路交朋友。', 'A traveler sees post after post about Spring Festival in China and can\'t tell what is true. So they come and see. Mimi the goat walks them through four cities, checking claims and making friends.'), kids: ['play', 'route', 'mimi', 'friends'] },
  play: { cat: 'game', img: 'room', title: L('玩法流程', 'How it plays'), sum: L('刷帖子、核查、交朋友、开圆桌', 'Scroll, check, make friends, meet at the table'), steps: [
    shot('room', L('刷帖子', 'Scroll'), L('在家里刷 #ChinaTravel。带说法的帖子会自动存进核查清单。', 'Scroll #ChinaTravel at home. Posts with a claim go into your check list.')),
    shot('shanghai', L('到现场核查', 'Check it in person'), L('每座城都会碰到清单上的说法。先猜对错，再看答案、解释和出处。', 'Each city brings up claims from your list. Guess first, then see the answer, the reason and the source.')),
    shot('beijing2', L('学着办事', 'Learn to get things done'), L('用护照买火车票，用手机付款，办退税，订年夜饭。做完会得到一张服务卡。', 'Buy a train ticket with a passport, pay by phone, claim a tax refund, book New Year\'s Eve dinner. You get a service card for each.')),
    shot('yingge', L('帮助旅伴', 'Help other travelers'), L('路上会遇到八位旅伴，他们也有拿不准的说法。帮他们查清楚，就能成为朋友。', 'You meet eight travelers who are unsure about things too. Check with them and you become friends.')),
    shot('table', L('圆桌会议', 'The round table'), L('大年初一，朋友们围坐在一起。最多选三个点子，再选一个最重要的，看它变成下一个春节的庙会。', 'On New Year\'s Day your friends sit down together. Pick up to three ideas and the one that matters most, then see it become next year\'s fair.')),
    shot('nextyear', L('带走一点什么', 'Take something home'), L('一份核查记录，一群可以继续聊天的朋友，一张能下载的旅行者卡片。', 'A fact-check report, friends you can keep chatting with, and a traveler card to download.'))] },
  route: { cat: 'game', img: 'beijing2', title: L('四城路线', 'The route'), sum: L('2027 年 2 月 1 日到 6 日，从上海到潮汕', 'February 1 to 6, 2027, from Shanghai to Chaoshan'), kids: ['shanghai', 'beijing', 'chengdu', 'chaoshan'] },
  shanghai: { cat: 'game', up: 'route', img: 'shanghai', title: L('上海', 'Shanghai'), sum: L('2 月 1 日，入境第一站', 'February 1, the first stop'), city: 'shanghai', body: L('<p>飞机落地浦东。先过边检，再到机场便利店，第一次用手机付款。</p><p>晚上去豫园看灯会，在豫园站办即买即退。詹姆斯在桥边看锦鲤，他有一个关于大豆的问题。</p>', '<p>You land at Pudong, go through border control and pay with your phone for the first time at the airport shop.</p><p>In the evening you visit the lantern festival at Yuyuan Garden and get an instant tax refund at Yuyuan Station. James is by the bridge, looking at the koi. He has a question about soybeans.</p>') },
  beijing: { cat: 'game', up: 'route', img: 'beijing', title: L('北京', 'Beijing'), sum: L('2 月 2 日到 3 日，庙会还没开', 'February 2 to 3, the fair isn\'t open yet'), city: 'beijing', body: L('<p>帖子说北京的庙会过年前就开了，到了门口才发现大门关着。咩咩带你改逛年货街，在那里学说「新年好」。</p><p>第二天用护照在 12306 买票，从丰台站坐夜车去成都。</p>', '<p>A post says Beijing\'s temple fairs open before New Year. At the gate, you find it closed. Mimi takes you to the New Year goods street instead, where you learn to say 新年好.</p><p>The next day you buy a ticket on 12306 with your passport and take the night train from Fengtai to Chengdu.</p>') },
  chengdu: { cat: 'game', up: 'route', img: 'chengdu', title: L('成都', 'Chengdu'), sum: L('2 月 4 日，熊猫灯会和川菜馆', 'February 4, panda lanterns and hot food'), city: 'chengdu', body: L('<p>成都的庙会倒是提前开了。逛完武侯祠庙会，晚上去看熊猫灯会。</p><p>川菜馆的服务员看到咩咩，以为是火锅的羊肉跑了出来。你可以帮她说话，也可以说「快把它抓走！」，后果自负。</p>', '<p>Chengdu\'s fair did open early. After the fair at Wuhou Shrine, you see the panda lanterns at night.</p><p>At the restaurant, the waiter thinks Mimi is the hotpot lamb on the run. You can speak up for her, or say "Quick, take her away!" and face the result.</p>') },
  chaoshan: { cat: 'game', up: 'route', img: 'chaoshan', title: L('潮汕', 'Chaoshan'), sum: L('2 月 5 日到 6 日，在民宿过除夕', 'February 5 to 6, New Year\'s Eve at a guesthouse'), city: 'chaoshan', body: L('<p>最后一站，跟民宿的一家人过年。捶牛肉丸，吃年夜饭，看春晚，守岁。</p><p>初一早上带两个大桔去拜年，再到街上看英歌舞。路上帮过的朋友，也在这时候回来了。</p>', '<p>At the last stop you spend New Year with a guesthouse family. You pound beef balls, eat New Year\'s Eve dinner, watch the Gala and stay up late.</p><p>In the morning you bring two mandarins and wish people a happy new year, then watch the Yingge dance. The friends you helped come back too.</p>') },
  mimi: { cat: 'game', img: 'nextyear', title: L('向导咩咩', 'Mimi, your guide'), sum: L('一只戴瓜皮帽的小羊，爱问「真的吗？」', 'A goat in a red cap who keeps asking "Really?"'), body: L('<p>2027 年是羊年，所以向导是一只小羊。她戴红色瓜皮帽，穿红马甲，背着旅行包，走到哪里都要问一句「真的吗？」。</p><p>她不会直接告诉你答案。她会先让你猜，再带你去看。</p>', '<p>2027 is the Year of the Goat, so your guide is a goat. She wears a red cap and a red vest, carries a travel bag, and asks "Really?" everywhere she goes.</p><p>She won\'t hand you the answer. She lets you guess first, then takes you to see.</p>') },
  friends: { cat: 'game', img: 'table', title: L('八位旅伴', 'Eight travel friends'), sum: L('来自八个 G20 国家，每人带来一个点子', 'From eight G20 countries, each with an idea') },

  handbook: { img: 'beijing2', nav: 1, title: L('通关手册', 'Handbook'), intro: L('出发前可以当攻略查。输入一个词，或者直接翻。', 'Use it as a guide before you travel. Type a word, or just browse.'), kids: ['claims', 'cards'] },
  claims: { cat: 'handbook', img: 'fair', title: L('说法和出处', 'Claims and sources'), sum: L('34 条关于中国和春节的说法，哪些是真的', '34 claims about China and Spring Festival') },
  cards: { cat: 'handbook', img: 'shanghai', title: L('出行服务卡', 'Service cards'), sum: L('付款、退税、买票、订餐、住宿，一步一步来', 'Paying, tax refunds, tickets, dinner and rooms, step by step') },

  tested: { img: 'chengdu2', nav: 1, title: L('我们的实测', 'What we tested'), intro: L('攻略会过时，所以我们自己试了一遍，也去问了别人。这里只写真的做过的。', 'Travel tips go out of date, so we tried things ourselves and asked other people. Only what we really did is written here.'), kids: ['alipay', 'train', 'comments', 'voices'] },
  alipay: { cat: 'tested', img: 'shanghai', title: L('用外国银行卡绑支付宝', 'Adding a foreign card to Alipay'), sum: L('一笔 12.90 元的付款，手续费是 0', 'A ¥12.90 payment, and the fee was zero'),
    fact: [[L('谁试的', 'Who'), L('组员 A 和家人', 'Team member A and family')], [L('什么时候', 'When'), L('2026 年 12 月', 'December 2026')], [L('用什么试的', 'With'), L('马来西亚手机号、护照、万事达卡和银联卡', 'Malaysian phone numbers, passports, Mastercard and UnionPay')], [L('结果', 'Result'), L('成功', 'It worked')]],
    body: L('<p>用自己国家的手机号就能注册，不需要先办中国号码。用护照做实名认证，很快就通过了。</p><p>绑卡的路径是「我的 → 银行卡 → 添加银行卡」，填卡号、有效期和 CVV2，同意条款就好。这次没有要求短信验证码。</p><h2>手续费</h2><p>我们用万事达卡付了一笔 12.90 元，手续费是 0 元。支付宝里写着，单笔超过 200 元才收国际服务费，费率是 3%。你自己的发卡银行可能另外收外币手续费。</p><h2>会卡住的地方</h2><ul><li>用外卡累计付满 15,000 元以后，要补充身份信息才能继续付。</li><li>外卡可以付给商家，不能发红包，也不能转账给朋友。</li></ul><p>这是我们几个人的经历，换一张卡、换一个国家，结果可能不同。</p>', '<p>You can sign up with a phone number from home. No Chinese number is needed first. The passport check passed quickly.</p><p>To add a card, go to Account, Bank Cards, Add Bank Card, then enter the number, expiry date and CVV2 and agree. We were not asked for a text code.</p><h2>Fees</h2><p>We paid ¥12.90 with a Mastercard and the fee was ¥0. Alipay says it charges an international service fee, 3%, only when one payment is over ¥200. Your own bank may add a foreign-currency fee.</p><h2>Where you can get stuck</h2><ul><li>After ¥15,000 in total with a foreign card, you must add more identity details before you can pay again.</li><li>A foreign card can pay shops, but can\'t send red envelopes or transfer money to friends.</li></ul><p>This is what happened to a few of us. With another card or country, it may differ.</p>') },
  train: { cat: 'tested', img: 'beijing2', title: L('用护照在 12306 买票', 'Buying a train ticket with a passport'), sum: L('身份核验等了大约一天', 'The identity check took about a day'),
    fact: [[L('谁试的', 'Who'), L('组员 B', 'Team member B')], [L('什么时候', 'When'), L('2026 年 12 月 7 日', 'December 7, 2026')], [L('用什么试的', 'With'), L('护照、12306 英文版', 'A passport and the English version of 12306')], [L('结果', 'Result'), L('约一天后核验通过', 'Verified in about a day')]],
    body: L('<p>用护照可以在网上买火车票，但要先做身份核验。我们提交以后，大约一天通过。2024 年的报道说一般要 3 到 5 个工作日，所以也可能更慢，建议至少提前 3 天。</p><h2>会卡住的地方</h2><ul><li>英文版没有候补功能。车票卖完了，只能换车次、换时间，或者去车站窗口。</li><li>姓名要和护照完全一样，拼写和顺序都不能错。</li><li>进站时要出示购票用的护照，由工作人员人工核验。</li></ul><p>我们把这些写进了游戏的北京章：玩家想买的车次卖完以后，要自己想办法换。</p>', '<p>You can buy train tickets online with a passport, but you must verify your identity first. Ours took about a day. A 2024 report said three to five working days, so it can be slower. Start at least three days before you travel.</p><h2>Where you can get stuck</h2><ul><li>The English version has no waitlist. If a train sells out, change the train or time, or go to a station window.</li><li>Your name must match your passport exactly, in spelling and order.</li><li>At the station, show the passport you booked with. Staff check it by hand.</li></ul><p>We put this into the Beijing chapter: the train you want sells out, and you have to find another way.</p>') },
  comments: { cat: 'tested', img: 'room', title: L('6,646 条评论里，大家在说什么', 'What people say in 6,646 comments'), sum: L('每 6 条评论，约有 1 条在说关于中国的「事实」', 'One in six comments states a "fact" about China'),
    fact: [[L('材料', 'Material'), L('131 条 YouTube 春节旅行视频，2023 到 2026 年', '131 YouTube videos on Spring Festival travel, 2023 to 2026')], [L('方法', 'Method'), L('抽 400 条，两位组员按同一套规则人工编码', '400 comments coded by hand by two team members with shared rules')]] },
  voices: { cat: 'tested', img: 'dinner', title: L('五位留学生怎么说', 'Five students, in their words'), sum: L('只有两位真的在中国过过春节', 'Only two had spent Spring Festival in China'),
    fact: [[L('时间地点', 'When and where'), L('2026 年 11 月 28 日到 12 月 3 日，武汉', 'November 28 to December 3, 2026, Wuhan')], [L('受访者', 'Who'), L('来自印度尼西亚（两位）、赞比亚、坦桑尼亚和马来西亚，都同意引用', 'From Indonesia (two), Zambia, Tanzania and Malaysia. All agreed to be quoted')]] },

  about: { img: 'dinner', nav: 1, title: L('关于我们', 'About us'), intro: L('三个学生，一门课，一个想弄清楚的问题：网上说的春节，到底有多少是真的？', 'Three students, one course and one question: how much of what the internet says about Spring Festival is true?'), kids: ['team', 'process', 'ai', 'sources'] },
  team: { cat: 'about', img: 'table', title: L('团队与分工', 'The team'), sum: L('三个人，三种活', 'Three people, three jobs') , body: L('<p>《年好！》是「数字媒介工程综合实践」课程的小组作品。</p><h3>A，技术</h3><p>游戏框架、对话系统、小游戏、发布，还有这个网页。绑卡实测也是 A 做的。</p><h3>B，美术</h3><p>场景、人物、界面的风格和验收，宣传片和演示文稿。12306 买票实测。</p><h3>C，内容</h3><p>说法和出处的核对、留学生访谈、中英文案、音乐和音效。</p>', '<p>Nian Hao! is a group project for the course Digital Media Engineering Practice.</p><h3>A, code</h3><p>Game framework, dialogue, mini-games, release and this website. Also tested adding a card to Alipay.</p><h3>B, art</h3><p>Style and approval of scenes, characters and interface, plus the film and slides. Also tested buying train tickets.</p><h3>C, content</h3><p>Checking claims and sources, student interviews, Chinese and English text, music and sound.</p>') },
  process: { cat: 'about', img: 'fair', title: L('一条说法怎么进游戏', 'How a claim gets into the game'), sum: L('选题、采访、核实、呈现', 'Find, ask, check, show') },
  ai: { cat: 'about', img: 'room', title: L('AI 使用说明', 'How we used AI'), sum: L('用了哪些工具，人做了什么', 'Which tools, and what people did'), body: L('<p>这个游戏用了很多 AI。哪里用了、怎么用、人做了什么，我们都有记录。</p><ul><li><b>代码和这个网页：</b>Claude 按组员的要求编写。需求、试玩、验收和是否采用，由组员决定。</li><li><b>场景和人物：</b>主要用 Gemini 生成，再由组员挑选、修改、统一颜色。</li><li><b>界面零件：</b>主要用 ChatGPT 生成，再抠图、缩小。</li><li><b>题目和台词：</b>部分由 AI 起草。事实由组员逐条打开出处核对，再改写定稿。</li><li><b>评论分析：</b>Claude 写采集脚本和汇总数字，编码规则和 400 条编码由组员完成。</li></ul><p>AI 会写错字，会画坏手，也会把没有的事说得很像真的。所以每张图都有人看过，每条事实都有出处。</p>', '<p>We used a lot of AI, and kept a record of where, how, and what people did.</p><ul><li><b>Code and this website:</b> written by Claude to our requests. We set the needs, played the builds and decided what to keep.</li><li><b>Scenes and characters:</b> mostly generated with Gemini, then chosen, edited and matched in color by us.</li><li><b>Interface parts:</b> mostly generated with ChatGPT, then cut out and resized.</li><li><b>Questions and lines:</b> some were drafted with AI. We opened the source for each fact, checked it and rewrote the text.</li><li><b>Comment study:</b> Claude wrote the collection script and totals. We made the coding rules and coded the 400 comments.</li></ul><p>AI misspells words, breaks hands and can make things up very convincingly. So a person looked at every picture, and every fact has a source.</p>') },
  sources: { cat: 'about', img: 'beijing', title: L('素材与版权', 'Credits'), sum: L('字体、音乐、地图、图片', 'Fonts, music, maps, pictures'), body: L('<ul><li><b>美术、剧情和代码：</b>本小组。AI 使用见「AI 使用说明」。</li><li><b>字体：</b>缝合像素字体 Fusion Pixel（OFL 1.1）。</li><li><b>游戏引擎：</b>Phaser 3.90（MIT）。</li><li><b>地图：</b>照标准地图 GS(2016)2923 描绘。</li><li><b>音乐：</b>开始和结尾的音乐、部分音效来自 Pixabay；"Carefree" Kevin MacLeod (incompetech.com)，CC BY 4.0；其余来自剪映音乐库，只用于本课程作品。</li><li><b>音效：</b>鞭炮声 designerschoice（Freesound，CC BY 4.0）；8-bit 音效 OpenGameArt（CC0）。</li><li><b>电视画面：</b>中央广播电视总台 2027 年春晚宣传图。</li></ul><p>完整的音乐清单在游戏的「设置 → 制作名单」里，事实的出处在「说法和出处」。</p>', '<ul><li><b>Art, story and code:</b> our team. See "How we used AI".</li><li><b>Font:</b> Fusion Pixel (OFL 1.1).</li><li><b>Game engine:</b> Phaser 3.90 (MIT).</li><li><b>Map:</b> drawn after standard map GS(2016)2923.</li><li><b>Music:</b> title and ending music and some effects from Pixabay; "Carefree" Kevin MacLeod (incompetech.com), CC BY 4.0; other tracks from the CapCut library, for this course project only.</li><li><b>Sounds:</b> firecrackers by designerschoice (Freesound, CC BY 4.0); 8-bit sounds from OpenGameArt (CC0).</li><li><b>TV pictures:</b> CMG 2027 Spring Festival Gala promotion.</li></ul><p>The full music list is in the game under Settings, Credits. Sources for facts are in "Claims and sources".</p>') },
  sitemap: { img: 'nextyear', title: L('网站地图', 'Site map') }
};

const QUOTES = [
  ['"My only image about it comes from Instagram reels."', L('来自坦桑尼亚的学生。她对春节的印象，全部来自 Instagram 短视频。', 'A student from Tanzania')],
  ['"All the streets that are usually busy, it\'s going to be dead empty."', L('来自印度尼西亚的学生，以为平时热闹的街上会空无一人。', 'A student from Indonesia')],
  ['"It\'s much more lively here. And people here cherish it so much, I can feel their joy and happiness."', L('来自印度尼西亚的学生，在中国过过春节。', 'A student from Indonesia who has spent Spring Festival in China')],
  ['"It looks like DeepSeek information is always updated."', L('来自赞比亚的学生，说自己从哪里找信息。', 'A student from Zambia, on where to find information')],
  ['「懂得这门语言」和适应当地的学习、生活环境，根本是两回事。', L('来自马来西亚的学生，会说中文。', 'A Chinese-speaking student from Malaysia: knowing the language and settling into life here are two different things')]
];
const CARDFIX = {   // 这两张卡的步骤原来画在图里，照卡面抄下来
  'sh-c2': [[L('找有 TAX FREE 标志的店。', 'Look for the TAX FREE sign.'), L('同一天在同一家店买满 200 元。', 'Spend ¥200 or more in one store on one day.'), L('出示护照，说要即买即退。', 'Show your passport and ask for an instant refund.'), L('离境时确认退税。', 'Get your refund confirmed when you leave China.')], [L('要用银行卡预授权。28 天内不离境会被扣回。', 'You need a card pre-authorization. Leave within 28 days or it is charged back.')]],
  'cs-c1': [[L('订之前先给房东发消息。', 'Message the host before you book.'), L('问能不能接待外国客人。', 'Ask if they can host foreign guests.'), L('入住时带好护照。', 'Bring your passport to check in.')], [L('登记不了？换一家，或者住附近的酒店。', "Can't register you? Try another place, or a hotel nearby.")]]
};
const CITY = { before: L('出发前', 'Before you go'), shanghai: L('上海', 'Shanghai'), beijing: L('北京', 'Beijing'), chengdu: L('成都', 'Chengdu'), chaoshan: L('潮汕', 'Chaoshan'), friends: L('旅伴问的', 'From friends') };
