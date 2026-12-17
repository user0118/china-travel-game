// 《年好！》  过场时顶部的「新年小知识」条（12/17 vv：坐地铁、高铁、飞机等的时候顺便看看知识点）
//   条放在左上角（右上角有中英切换、徽章槽、手册按钮），每 5 秒换一条，淡入淡出；同一趟里不重复。
//   内容请 C 核对（_src 是出处线索，不显示在游戏里）。
export const FACTS = [
  { en: 'Chunyun, the Spring Festival travel rush, lasts about 40 days.', zh: '春运大约持续 40 天。', _src: '国家发改委、交通运输部每年的春运通知' },
  { en: 'In Dec 2024, UNESCO listed the Spring Festival as Intangible Cultural Heritage.', zh: '2024 年 12 月，春节列入联合国教科文组织非物质文化遗产名录。', _src: 'UNESCO 2024-12-04' },
  { en: "Since 2025, New Year's Eve is also a public holiday in China.", zh: '从 2025 年起，除夕也放假了。', _src: '国务院 2024-11-12 修改《全国年节及纪念日放假办法》' },
  { en: 'Fu (luck) is often hung upside down: "fu dao le" sounds like "luck has arrived".', zh: '「福」字常倒着贴：「福倒了」听起来像「福到了」。', _src: '民俗常识' },
  { en: 'Niangao (rice cake) sounds like "higher every year".', zh: '年糕谐音「年年高」。', _src: '民俗常识' },
  { en: 'Red envelopes hold money for good luck. Many are sent by phone now.', zh: '红包里装钱，图个吉利。现在很多人用手机发红包。', _src: '常识' },
  { en: 'Staying up late on New Year\'s Eve is called shousui, "guarding the year".', zh: '除夕晚上熬夜不睡叫「守岁」。', _src: '民俗常识' },
  { en: 'The Lantern Festival, on the 15th day, ends the New Year celebrations.', zh: '正月十五元宵节，过完才算过完年。', _src: '民俗常识' },
  { en: 'CCTV\'s Spring Festival Gala has aired on New Year\'s Eve since 1983.', zh: '央视春晚从 1983 年开始，每年除夕晚上播。', _src: 'CCTV' },
  { en: 'Dumplings are a New Year must in the north; the south often has niangao.', zh: '北方过年少不了饺子，南方常吃年糕。', _src: '民俗常识' }
];

export const FactsMixin = {
  // 开始轮播；返回停止的函数。scene 里已经有 this.u（放到界面相机上）
  startFacts() {
    this.stopFacts();
    const zh = () => !!window.__NH_ZH || (this.S && this.S.lang === 'zh');
    const c = this.add.container(0, 0).setDepth(9000);
    if (this.u) this.u(c);
    const X = 8, W = 356, Y = 6;   // 左上角（右边是中英切换、徽章槽和手册按钮）
    const bg = this.add.graphics();
    const tag = this.add.text(X + 8, 0, '', { fontFamily: this.FONT, fontSize: '10px', color: '#FCEBC8', resolution: this.res ? this.res() : 1 }).setOrigin(0, 0.5);
    const body = this.add.text(0, 0, '', { fontFamily: this.FONT, fontSize: '12px', color: '#FCEBC8', resolution: this.res ? this.res() : 1, lineSpacing: 2 }).setOrigin(0, 0);
    c.add([bg, tag, body]);
    this.S.factI = this.S.factI || Math.floor(Math.random() * FACTS.length);
    const draw = () => {
      const f = FACTS[this.S.factI % FACTS.length];
      this.S.factI += 1;
      tag.setText(zh() ? '新年小知识' : 'New Year fact');
      const tagW = Math.ceil(tag.width) + 10;
      const tx = X + 8 + tagW + 6;
      body.setStyle({ wordWrap: { width: X + W - 8 - tx, useAdvancedWrap: true } });
      body.setText(zh() ? f.zh : f.en);
      const h = Math.max(20, Math.ceil(body.height) + 8);
      bg.clear();
      bg.fillStyle(0x2A1810, 0.86).fillRoundedRect(X, Y, W, h, 5);
      bg.lineStyle(1, 0xE9B95E, 0.9).strokeRoundedRect(X + 0.5, Y + 0.5, W - 1, h - 1, 5);
      bg.fillStyle(0xBF4932, 1).fillRoundedRect(X + 5, Y + h / 2 - 7, tagW, 14, 3);
      tag.setPosition(X + 10, Y + h / 2);
      body.setPosition(tx, Y + (h - body.height) / 2);
    };
    c.setAlpha(0);
    draw();
    this.tweens.add({ targets: c, alpha: 1, duration: 300 });
    const timer = this.time.addEvent({
      delay: 5000, loop: true, callback: () => {
        this.tweens.add({ targets: c, alpha: 0, duration: 200, onComplete: () => { if (!c.active) return; draw(); this.tweens.add({ targets: c, alpha: 1, duration: 250 }); } });
      }
    });
    this.factsStop = () => { timer.remove(); c.destroy(); this.factsStop = null; };
    return this.factsStop;
  },
  stopFacts() { if (this.factsStop) this.factsStop(); }
};
