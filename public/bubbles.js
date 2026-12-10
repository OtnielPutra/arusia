// Gelembung dekor latar (posisi persis dari Figma). Pakai data-bub="dash" atau "login" pada <body>.
(function () {
  var D = {
    dash: { y: 600, h: 424, c: [[303.19,699.75,12,.797],[620.55,971.66,12,.537],[94.1,982.71,6,.419],[1342.27,635.25,9.5,.621],[249.56,706.83,4,.6],[708.11,617.72,16,.492],[9,777.89,3,.455],[1343.66,967.33,13,.735],[1399.42,915.56,13.5,.507],[595.58,826.05,9.5,.675],[968.77,947.44,11,.73],[1431.57,821.07,8.5,.789],[519.19,742.7,4,.669],[1078.34,981.65,15.5,.457],[1034.5,800.03,10,.604]] },
    login: { y: 540, h: 360, c: [[1264.63,810.49,6.5,.528],[280.52,609.65,10.5,.72],[498.71,901.82,12,.488],[1329.13,557.32,3,.36],[1012.22,587.34,14.5,.776],[1013.27,553.08,5.5,.357],[1179.64,843.51,10.5,.499],[1044.84,757.03,15.5,.7],[1024.08,776.4,12.5,.37],[889.11,762.51,6,.45],[903.83,871.77,11,.757],[87.97,690.03,12,.647]] }
  };
  var d = D[document.body.dataset.bub || 'dash'];
  var s = d.c.map(function (b) { return '<circle cx="' + b[0] + '" cy="' + b[1] + '" r="' + (b[2] - 0.5) + '" opacity="' + b[3] + '" style="animation:drift 10s linear infinite;--dx:' + ((Math.random() - 0.5) * 60).toFixed(0) + 'px;--dy:' + (-50 - Math.random() * 90).toFixed(0) + 'px"/>'; }).join('');
  var el = document.createElement('div');
  el.className = 'bub';
  el.innerHTML = '<svg width="1440" height="' + d.h + '" viewBox="0 ' + d.y + ' 1440 ' + d.h + '" fill="rgba(255,255,255,.12)" stroke="rgba(255,255,255,.4)" style="flex:none">' + s + '</svg>';
  document.body.insertBefore(el, document.body.firstChild);
})();
