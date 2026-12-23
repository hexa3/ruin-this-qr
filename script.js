// qr code website
// script.js NEW NEW (use this one)

console.log("hello");
console.log("script loaded");

// TODO split this into more files

var black = '#14201b';
var blue = "#2438d6"
var red = '#e0401c';
var total_bytes = [26, 44, 70, 100, 134, 172];
var test = "test";
var qrCount = 0; // not used

// extra bytes and blocks for every size, copied from the big table
var extraL = [7, 10, 15, 20, 26, 18]
var blocksL = [1, 1, 1, 1, 1, 2]
var extraM = [10, 16, 26, 18, 24, 16];
var blocksM = [1, 1, 1, 2, 2, 4];
var extraQ = [13, 22, 18, 26, 18, 24];
var blocksQ = [1, 1, 2, 2, 4, 4];
var extraH = [17, 28, 22, 16, 22, 28];
var blocksH = [1, 1, 2, 4, 4, 4];


// ------------ weird byte math ------------
// idk why but the normal math doesnt work for this, you need these 2 lists

var expList = [];
var logList = []
var num = 1;
for (var i=0; i<255; i++) {
  expList[i] = num;
  expList[i + 255] = num;
  logList[num]=i
  num = num * 2;
  if (num>255) {
    num = num ^ 285;
  }
}

function times(a, b) {
    if (a==0) {
        return 0
    }
    if (b==0) {
        return 0
    }
    return expList[logList[a] + logList[b]];
}

function flip(a) {
  return expList[255 - logList[a]];
}

function get_extra(level, v) {
  if (level == "L") {
    return extraL[v - 1];
  }
  if (level == 'M') {
    return extraM[v - 1]
  }
  if (level == "Q") {
    return extraQ[v - 1];
  }
  if (level == "H") {
     return extraH[v - 1];
  }
}

function getBlocks(level, v) {
  if (level == "L") {
    return blocksL[v - 1];
  }
  if (level == "M") {
    return blocksM[v - 1];
  }
  if (level == "Q") {
    return blocksQ[v - 1]
  }
  if (level == "H") {
    return blocksH[v - 1];
  }
}

// how many normal bytes each block has
function getBlockSizes(level, v) {
  var blocks = getBlocks(level, v);
  var all = total_bytes[v - 1];
var small = Math.floor(all / blocks);
  var left = all % blocks;
  var list = [];
  for (var i = 0; i < blocks; i++) {
  var n=small - get_extra(level, v);
    if (i >= blocks - left) {
      n = n + 1;
    }
    list.push(n);
  }
  return list
}

function getRoom(level, v) {
    var sizes = getBlockSizes(level, v);
    var total = 0;
    for (var i = 0; i < sizes.length; i++) {
        total = total + sizes[i];
    }
    return total - 2;
}

// the bytes get mixed up between the blocks. this gives [block, place] for each one
function getOrder(level, v) {
  var sizes = getBlockSizes(level, v);
  var extra = get_extra(level, v);
  var list = [];
  for (var i = 0; i < 200; i++) {
  for (var b = 0; b < sizes.length; b++) {
      if (i<sizes[b]) {
        list.push([b, i]);
      }
    }
  }
  for (var i = 0; i < extra; i++) {
    for (var b = 0; b < sizes.length; b++) {
      list.push([b, sizes[b] + i]);
    }
  }
  return list
}

// makes the extra bytes
function makeExtra(data, count) {
    var gen = [1]
    for (var i = 0; i < count; i++) {
        var next = [];
        for (var j = 0; j < gen.length + 1; j++) {
             next.push(0)
       }
        for (var j=0; j<gen.length; j++) {
            next[j] = next[j] ^ gen[j];
            next[j + 1] = next[j + 1] ^ times(gen[j], expList[i]);
           }
        gen = next;
    }
    var rest=[];
    for (var i = 0; i < data.length; i++) {
        rest.push(data[i]);
    }
    for (var i=0; i<count; i++) {
        rest.push(0);
    }
    for (var i = 0; i < data.length; i++) {
        var first = rest[i];
        if (first != 0) {
               for (var j = 0; j < gen.length; j++) {
                rest[i + j] = rest[i + j] ^ times(gen[j], first);
            }
        }
    }
  return rest.slice(data.length);
}

function putIn(poly, x) {
    var total=0;
    for (var i=poly.length - 1; i >= 0; i--) {
        total = times(total, x) ^ poly[i];
    }
    return total;
}

// fixes the wrong bytes. returns null if it cant
// this took forever, dont touch
function fixBlock(block, count) {
  var syn = [];
  var allGood = true
  for (var i = 0; i < count; i++) {
    var total = 0;
    for (var j = 0; j < block.length; j++) {
      total = times(total, expList[i]) ^ block[j];
    }
    syn.push(total);
    if (total != 0) {
      allGood = false
    }
  }
  if (allGood==true) {
    return block
  }

  var c = [1]
  var b = [1];
  var len = 0;
 var m = 1
  var bb=1;
  for (var n = 0; n < count; n++) {
    var d = syn[n];
  for (var i = 1; i <= len; i++) {
      d = d ^ times(c[i] || 0, syn[n - i]);
    }
    if (d == 0) {
      m=m + 1;
    } else {
      var old = c.slice();
      var s = times(d, flip(bb));
      while (c.length < b.length + m) {
        c.push(0);
      }
      for (var i = 0; i < b.length; i++) {
      c[i + m] = c[i + m] ^ times(s, b[i]);
    }
      if (2 * len <= n) {
        len = n + 1 - len;
        b = old;
        bb=d;
        m = 1;
      } else {
        m = m + 1;
      }
    }
  }
  if (len > count / 2) {
    return null;
  }

  var top1 = [];
  for (var i = 0; i < count; i++) {
    var total = 0;
    for (var j = 0; j <= i; j++) {
      if (j < c.length) {
        total = total ^ times(c[j], syn[i - j]);
      }
    }
    top1.push(total);
  }
  var bottom1=[];
  for (var i = 1; i < c.length; i++) {
     if (i % 2 == 1) {
      bottom1.push(c[i])
    } else {
      bottom1.push(0);
    }
  }

  var answer = block.slice();
  var found = 0;
  for (var i = 0; i < block.length; i++) {
    var x = expList[block.length - 1 - i];
    var x2 = flip(x);
    if (putIn(c, x2) == 0) {
      var z = putIn(bottom1, x2);
      if (z == 0) {
        return null
      }
      answer[i] = answer[i] ^ times(x, times(putIn(top1, x2), flip(z)));
      found = found + 1
    }
  }
  if (found == len) {
    return answer;
  }
  return null;
}


// ------------ where everything goes ------------

function getMask(mask, x, y) {
   if (mask == 0) {
        return (x + y) % 2 == 0;
    }
    if (mask == 1) {
        return y % 2==0;
   }
    if (mask == 2) {
        return x % 3 == 0
    }
    if (mask == 3) {
        return (x + y) % 3 == 0;
    }
    if (mask == 4) {
        return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 == 0;
    }
    if (mask == 5) {
        return ((x * y) % 2) + ((x * y) % 3) == 0;
    }
    if (mask == 6) {
        return (((x * y) % 2) + ((x * y) % 3)) % 2 == 0
    }
    if (mask == 7) {
        return (((x + y) % 2) + ((x * y) % 3)) % 2 == 0;
    }
    return false;
}

// the 15 settings squares, there is 2 of them
function spots1(size) {
     return [[8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8], [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]];
}
function spots2(size) {
  return [[size - 1, 8], [size - 2, 8], [size - 3, 8], [size - 4, 8], [size - 5, 8], [size - 6, 8], [size - 7, 8], [size - 8, 8], [8, size - 7], [8, size - 6], [8, size - 5], [8, size - 4], [8, size - 3], [8, size - 2], [8, size - 1]];
}

function makeCorner(kinds, start, cx, cy, size) {
  for (var y = cy - 4; y <= cy + 4; y++) {
    for (var x = cx - 4; x <= cx + 4; x++) {
      if (x >= 0 && y >= 0 && x < size && y < size) {
        var far = Math.max(Math.abs(x - cx), Math.abs(y - cy))
        kinds[y][x] = "corner"
        if (far == 2 || far == 4) {
          start[y][x] = 0;
        } else {
          start[y][x] = 1;
        }
      }
    }
  }
}

function getLayout(v) {
  var size = 17 + 4 * v
  var kinds = [];
  var start = []
  for (var y = 0; y < size; y++) {
    kinds.push([]);
    start.push([]);
    for (var x = 0; x < size; x++) {
      kinds[y].push("data");
      start[y].push(0)
    }
}
  // dotted lines
  for (var i = 0; i < size; i++) {
    kinds[6][i] = "timing"
    kinds[i][6] = "timing";
    if (i % 2 == 0) {
      start[6][i]=1;
      start[i][6] = 1;
    }
  }
  makeCorner(kinds, start, 3, 3, size);
  makeCorner(kinds, start, size - 4, 3, size);
  makeCorner(kinds, start, 3, size - 4, size);
  // small square
  if (v > 1) {
    for (var y = size - 9; y <= size - 5; y++) {
      for (var x = size - 9; x <= size - 5; x++) {
        var far = Math.max(Math.abs(x - (size - 7)), Math.abs(y - (size - 7)));
        kinds[y][x] = 'align'
        if (far == 1) {
          start[y][x]=0;
        } else {
          start[y][x] = 1;
        }
      }
    }
  }
  var s1=spots1(size);
  var s2 = spots2(size);
  for (var i = 0; i < 15; i++) {
    kinds[s1[i][1]][s1[i][0]] = "format";
    kinds[s2[i][1]][s2[i][0]] = "format";
  }
  kinds[size - 8][8] = "format"
  start[size - 8][8] = 1;

  // zigzag
  var path=[];
  var goingUp = true;
  var right = size - 1;
  while (right>0) {
    if (right == 6) {
      right = 5;
    }
    for (var i = 0; i < size; i++) {
      var y = i;
    if (goingUp == true) {
        y = size - 1 - i;
      }
      if (kinds[y][right] == "data") {
        path.push([right, y]);
      }
      if (kinds[y][right - 1] == "data") {
        path.push([right - 1, y]);
      }
    }
    goingUp=!goingUp;
    right = right - 2;
  }
  return { size: size, kinds: kinds, start: start, path: path };
}

function getSettings(level, mask) {
  var n = 0;
  if (level == "L") {
    n = 1;
  }
  if (level == "M") {
    n=0;
     }
  if (level == "Q") {
   n=3;
  }
  if (level == "H") {
    n = 2;
  }
  var data = n * 8 + mask;
  var rest = data;
     for (var i = 0; i < 10; i++) {
    rest = (rest << 1) ^ ((rest >> 9) * 1335);
  }
  return ((data << 10) | rest) ^ 21522;
}


// ------------ make a code ------------

function toBits(n) {
    var s = n.toString(2);
    while (s.length < 8) {
         s = "0" + s;
    }
    return s;
}

function makeQR(text, level, minV) {
 var bytes = new TextEncoder().encode(text);
  var v = minV
  while (v <= 6 && getRoom(level, v) < bytes.length) {
    v = v + 1; // v goes up
  }
  if (v > 6) {
    return null;
  }
   var bits = "0100" + toBits(bytes.length);
  for (var i=0; i<bytes.length; i++) {
    bits=bits + toBits(bytes[i]);
  }
  bits = bits + "0000"
  var data = [];
  for (var i = 0; i < bits.length; i = i + 8) {
    data.push(parseInt(bits.substring(i, i + 8), 2));
  }
  var filler = 236;
  while (data.length<getRoom(level, v) + 2) {
    data.push(filler);
    if (filler == 236) {
      filler = 17
    } else {
      filler = 236;
    }
  }
  var sizes=getBlockSizes(level, v)
  var blocks = [];
  var place = 0;
  for (var i = 0; i < sizes.length; i++) {
    var part = data.slice(place, place + sizes[i]);
    place = place + sizes[i]
    blocks.push(part.concat(makeExtra(part, get_extra(level, v))))
  }
  var order = getOrder(level, v)
  var stream = [];
  for (var i = 0; i < order.length; i++) {
    stream.push(blocks[order[i][0]][order[i][1]]);
  }

  var qr = {};
  qr.text = text;
     qr.v = v;
  qr.level = level
  qr.stream = stream;
  qr.size = 17 + 4 * v;
  // try all 8 and keep the best
  var best = 99999999;
  for (var i = 0; i < 8; i++) {
    var s = getScore(drawQR(qr, i))
    // console.log(i, s);
   if (s < best) {
      best = s;
      qr.mask=i;
    }
  }
  qr.squares = drawQR(qr, qr.mask);
  return qr
}

function drawQR(qr, mask) {
  var lay = getLayout(qr.v);
  var m = lay.start;
  for (var i = 0; i < lay.path.length; i++) {
    var x = lay.path[i][0];
    var y = lay.path[i][1];
    var bit = 0;
    if (Math.floor(i / 8) < qr.stream.length) {
      bit = Number(toBits(qr.stream[Math.floor(i / 8)])[i % 8]);
     }
     if (getMask(mask, x, y) == true) {
      if (bit == 1) {
        bit = 0;
      } else {
        bit = 1
     }
    }
    m[y][x] = bit;
  }
  var mask2 = mask;
  if (mask2 == -1) {
    mask2=0
  }
  var f = getSettings(qr.level, mask2);
  var s1 = spots1(lay.size);
  var s2=spots2(lay.size);
  for (var i = 0; i < 15; i++) {
       m[s1[i][1]][s1[i][0]] = (f >> i) & 1;
    m[s2[i][1]][s2[i][0]] = (f >> i) & 1;
  }
  return m;
}

function score_line(line) {
  var score=0;
  var run = 1;
  for (var i = 1; i <= line.length; i++) {
    if (i<line.length && line[i]==line[i - 1]) {
      run = run + 1;
    } else {
      if (run >= 5) {
        score = score + run - 2;
      }
    run = 1;
    }
  }
  var s = "0000" + line.join("") + "0000";
  for (var i = 0; i + 11 <= s.length; i++) {
    var piece = s.substring(i, i + 11);
    if (piece == "10111010000") {
      score = score + 40
    }
    if (piece == "00001011101") {
      score=score + 40;
    }
  }
  return score;
}

// lower is better
function getScore(m) {
  var size = m.length;
  var score = 0;
  for (var y = 0; y < size; y++) {
    score = score + score_line(m[y]);
  }
  for (var x = 0; x < size; x++) {
    var line = [];
     for (var y = 0; y < size; y++) {
      line.push(m[y][x]);
    }
    score = score + score_line(line);
  }
  var dark = 0;
  for (var y = 0; y < size; y++) {
    for (var x = 0; x < size; x++) {
      if (m[y][x] == 1) {
        dark = dark + 1; // adds 1 to dark
      }
         if (x > 0 && y > 0) {
        if (m[y][x] == m[y - 1][x] && m[y][x] == m[y][x - 1] && m[y][x] == m[y - 1][x - 1]) {
          score=score + 3;
        }
      }
    }
  }
   score = score + Math.floor(Math.abs((dark * 20) / (size * size) - 10)) * 10;
  return score;
}


// ------------ read a code ------------

// returns the text, or "BAD FORMAT" or "BAD BYTES"
// this function reads the qr
function readQR(m) {
  var size = m.length;
  var v = (size - 17) / 4;

  // settings
  var bestWrong=99;
  var level = "";
  var mask=0;
  var levels = ["L", "M", "Q", "H"]
  for (var copy = 1; copy <= 2; copy++) {
    var s = spots1(size);
    if (copy==2) {
      s=spots2(size);
    }
    for (var a = 0; a < 4; a++) {
      for (var b = 0; b < 8; b++) {
        var f = getSettings(levels[a], b);
        var wrong=0;
        for (var i = 0; i < 15; i++) {
          if (m[s[i][1]][s[i][0]] != ((f >> i) & 1)) {
            wrong = wrong + 1;
          }
        }
        if (wrong < bestWrong) {
          bestWrong=wrong;
          level = levels[a];
          mask=b;
        }
      }
    }
  }
  if (bestWrong > 3) {
    return "BAD FORMAT";
  }

  var path = getLayout(v).path;
  var stream = []
  for (var i = 0; i < total_bytes[v - 1]; i++) {
    var byte = ""
    for (var j = 0; j < 8; j++) {
      var x = path[i * 8 + j][0];
      var y = path[i * 8 + j][1];
      var bit=m[y][x];
      if (getMask(mask, x, y) == true) {
        bit = 1 - bit;
      }
      byte = byte + bit;
       }
    stream.push(parseInt(byte, 2));
  }

  var sizes=getBlockSizes(level, v);
  var order = getOrder(level, v);
  var blocks = [];
  for (var i = 0; i < sizes.length; i++) {
    blocks.push([]);
  }
  for (var i=0; i<order.length; i++) {
    blocks[order[i][0]][order[i][1]] = stream[i];
  }
  var bits = ""
  for (var i = 0; i < blocks.length; i++) {
    var fixed = fixBlock(blocks[i], get_extra(level, v));
    if (fixed == null) {
      return "BAD BYTES";
    }
    for (var j = 0; j < sizes[i]; j++) {
      bits = bits + toBits(fixed[j]);
    }
  }
   var len = parseInt(bits.substring(4, 12), 2);
  if (bits.substring(0, 4) != "0100" || len > getRoom(level, v)) {
    return "BAD BYTES";
  }
  var bytes = []
  for (var i = 0; i < len; i++) {
    bytes.push(parseInt(bits.substring(12 + i * 8, 20 + i * 8), 2));
  }
  return new TextDecoder().decode(new Uint8Array(bytes));
}

// returns a list of how many bytes are wrong in every block
function countWrong(qr, m) {
  var path = getLayout(qr.v).path;
  var order = getOrder(qr.level, qr.v);
  var list=[];
  for (var i = 0; i < getBlocks(qr.level, qr.v); i++) {
    list.push(0);
  }
  for (var i = 0; i < qr.stream.length; i++) {
    var isWrong = false;
    for (var j = 0; j < 8; j++) {
      var x = path[i * 8 + j][0]
      var y = path[i * 8 + j][1];
      if (m[y][x] != qr.squares[y][x]) {
        isWrong = true;
      }
    }
    if (isWrong==true) {
      list[order[i][0]]=list[order[i][0]] + 1;
    }
  }
  return list;
}

function AddUp(list) {
  var total=0
  for (var i=0; i<list.length; i++) {
    total = total + list[i]
  }
  return total;
}


// ------------ the ones you can draw on ------------

function start_canvas(canvas, size, scale) {
  canvas.width = (size + 8) * scale;
  canvas.height=(size + 8)*scale;
  var ctx = canvas.getContext("2d");
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  return ctx;
}

function makePad(box) {
  var pad = {};
  box.innerHTML =
    '<canvas aria-label="A QR code you can draw on"></canvas>' +
    '<div class="pad-below">' +
    '<p class="says" aria-live="polite"></p>' +
    '<div class="meters" title="Wrong bytes in each block. If one fills up, the code is dead."></div>' +
    '<div class="tools">' +
    '<button type="button" class="b1" aria-pressed="true">Marker</button>' +
    '<button type="button" class="b2" aria-pressed="false">White-out</button>' +
    '<button type="button" class="b3">Clean it</button>' +
    '<label><input type="checkbox"> show wrong squares</label>' +
    '</div>' +
    '</div>';
  pad.canvas = box.querySelector("canvas");
  pad.says = box.querySelector(".says");
  pad.meters = box.querySelector(".meters");
  pad.check = box.querySelector("input");
  pad.color=blue;
 pad.drawing = false; // not drawing
  pad.lastX = 0;
  pad.lastY = 0;
  pad.seen = null;
  // second canvas that you cant see
  pad.canvas2 = document.createElement("canvas");
  pad.ctx2 = pad.canvas2.getContext("2d", { willReadFrequently: true });

  var b1 = box.querySelector(".b1")
  var b2 = box.querySelector('.b2');
  b1.onclick = function () {
    pad.color = blue;
    b1.setAttribute('aria-pressed', 'true')
    b2.setAttribute("aria-pressed", "false");
  };
  b2.onclick = function () {
    pad.color = "#fff";
   b1.setAttribute('aria-pressed', 'false');
    b2.setAttribute('aria-pressed', 'true');
  };
  box.querySelector('.b3').onclick = function () {
    loadPad(pad, pad.qr);
  };
  pad.check.onchange=function () {
    showPad(pad);
  };
  pad.canvas.onpointerdown = function (e) {
    if (e.button == 0) {
      pad.canvas.setPointerCapture(e.pointerId);
      pad.drawing = true;
      var rect=pad.canvas.getBoundingClientRect();
      pad.lastX = (e.clientX - rect.left) * (pad.canvas.width / rect.width);
      pad.lastY = (e.clientY - rect.top) * (pad.canvas.width / rect.width);
     drawLine(pad, pad.lastX, pad.lastY);
    }
  };
  pad.canvas.onpointermove = function (e) {
    if (pad.drawing == true) {
      var rect = pad.canvas.getBoundingClientRect();
      var x = (e.clientX - rect.left) * (pad.canvas.width / rect.width);
      var y = (e.clientY - rect.top) * (pad.canvas.width / rect.width);
      drawLine(pad, x, y);
    }
  };
  pad.canvas.onpointerup = function () {
    if (pad.drawing == true) {
      pad.drawing=false;
      checkPad(pad);
    }
  };
  pad.canvas.onpointercancel = function () {
    if (pad.drawing == true) {
      pad.drawing = false;
      checkPad(pad)
    }
  };
  return pad; // return the pad
}

function loadPad(pad, qr) {
  pad.qr = qr;
  pad.scale = Math.floor(960 / (qr.size + 8))
  start_canvas(pad.canvas2, qr.size, pad.scale)
  for (var y = 0; y < qr.size; y++) {
    for (var x = 0; x < qr.size; x++) {
      if (qr.squares[y][x] == 1) {
        pad.ctx2.fillStyle = "#14201b";
        pad.ctx2.fillRect((x + 4) * pad.scale, (y + 4) * pad.scale, pad.scale, pad.scale);
      }
    }
  }
pad.canvas.width = pad.canvas2.width;
  pad.canvas.height=pad.canvas2.height;
  checkPad(pad);
}

function drawLine(pad, x, y) {
  pad.ctx2.strokeStyle = pad.color
  pad.ctx2.lineWidth = pad.canvas2.width / 30
  pad.ctx2.lineCap = "round";
  pad.ctx2.beginPath();
  pad.ctx2.moveTo(pad.lastX, pad.lastY);
pad.ctx2.lineTo(x, y)
  pad.ctx2.stroke();
  pad.lastX = x;
     pad.lastY = y;
showPad(pad);
}

function isDark(pad, x, y) {
  var i=(Math.floor(y)*pad.canvas2.width + Math.floor(x))*4;
  var light = pad.pixels[i] * 0.3 + pad.pixels[i + 1] * 0.59 + pad.pixels[i + 2] * 0.11
  if (light < 128) {
    return true;
  } else {
    return false;
  }
}

// same as isDark but for corners
function isDark2(pad, x, y) {
  if (x < 0 || y < 0 || x >= pad.canvas2.width || y >= pad.canvas2.width) {
    return false;
  }
  return isDark(pad, x, y)
}

// goes across (or down) a corner and checks its 1 1 3 1 1
function checkStripes(pad, cx, cy, move, down) {
  var midX = (cx + 4.5) * pad.scale;
  var midY = (cy + 4.5) * pad.scale
  var limit = pad.scale * 8;
  function look(n) {
    if (down == true) {
      return isDark2(pad, midX + move, midY + n);
    } else {
      return isDark2(pad, midX + n, midY + move);
    }
  }
  if (look(0) == false) {
    return false
  }
  // going left
  var l1 = 0;
  var l2 = 0;
  var l3=0;
  var i = -1;
  while (i > -limit && look(i) == true) {
    i = i - 1;
    l1 = l1 + 1;
  }
  while (i > -limit && look(i) == false) {
    i = i - 1;
    l2 = l2 + 1;
  }
  while (i > -limit && look(i) == true) {
    i=i - 1;
     l3=l3 + 1;
  }
  // going right
  var r1 = 0;
  var r2=0;
  var r3 = 0
  i=1;
  while (i<limit && look(i)==true) {
    i = i + 1;
    r1 = r1 + 1;
  }
  while (i < limit && look(i) == false) {
    i = i + 1;
    r2 = r2 + 1;
  }
  while (i<limit && look(i)==true) {
    i = i + 1;
    r3 = r3 + 1;
  }
  var middle = l1 + r1 + 1;
  var one = (l3 + l2 + middle + r2 + r3) / 7;
  if (Math.abs(l3 - one) >= one * 0.5) {
    return false;
  }
  if (Math.abs(l2 - one) >= one * 0.5) {
    return false;
  }
  if (Math.abs(middle - one * 3) >= one * 1.5) {
    return false;
  }
  if (Math.abs(r2 - one) >= one * 0.5) {
    return false;
  }
  if (Math.abs(r3 - one) >= one * 0.5) {
    return false;
  }
  return true;
}

function check_corner(pad, cx, cy) {
  var s = pad.scale;
  var across = false;
  var down = false;
  if (checkStripes(pad, cx, cy, -s, false) || checkStripes(pad, cx, cy, -s / 2, false) || checkStripes(pad, cx, cy, 0, false) || checkStripes(pad, cx, cy, s / 2, false) || checkStripes(pad, cx, cy, s, false)) {
    across = true;
  }
     if (checkStripes(pad, cx, cy, -s, true) || checkStripes(pad, cx, cy, -s / 2, true) || checkStripes(pad, cx, cy, 0, true) || checkStripes(pad, cx, cy, s / 2, true) || checkStripes(pad, cx, cy, s, true)) {
    down = true
  }
  if (across == true && down == true) {
    return true;
  }
  return false
}

function checkPad(pad) {
var qr = pad.qr;
     pad.pixels=pad.ctx2.getImageData(0, 0, pad.canvas2.width, pad.canvas2.height).data;
  // look at 9 spots in every square
  pad.seen=[];
  for (var y = 0; y < qr.size; y++) {
    var row = [];
    for (var x = 0; x < qr.size; x++) {
      var count = 0;
       if (isDark(pad, (x + 4 + 0.3)*pad.scale, (y + 4 + 0.3)*pad.scale)) { count=count + 1; }
      if (isDark(pad, (x + 4 + 0.5) * pad.scale, (y + 4 + 0.3) * pad.scale)) { count = count + 1; }
      if (isDark(pad, (x + 4 + 0.7)*pad.scale, (y + 4 + 0.3)*pad.scale)) { count=count + 1; }
      if (isDark(pad, (x + 4 + 0.3) * pad.scale, (y + 4 + 0.5) * pad.scale)) { count = count + 1; }
      if (isDark(pad, (x + 4 + 0.5)*pad.scale, (y + 4 + 0.5)*pad.scale)) { count=count + 1; }
      if (isDark(pad, (x + 4 + 0.7) * pad.scale, (y + 4 + 0.5) * pad.scale)) { count = count + 1; }
      if (isDark(pad, (x + 4 + 0.3)*pad.scale, (y + 4 + 0.7)*pad.scale)) { count=count + 1; }
      if (isDark(pad, (x + 4 + 0.5) * pad.scale, (y + 4 + 0.7) * pad.scale)) { count = count + 1; }
      if (isDark(pad, (x + 4 + 0.7) * pad.scale, (y + 4 + 0.7) * pad.scale)) { count = count + 1; }
      if (count >= 5) {
        row.push(1);
      } else {
        row.push(0);
      }
    }
    pad.seen.push(row);
  }

  var list = countWrong(qr, pad.seen);
  var wrong = AddUp(list);
  var all = qr.stream.length;
  var result=readQR(pad.seen)
 var words = '';
  var cls = "says broken";
  if (check_corner(pad, 3, 3) == false) {
    words = 'dead. a scanner cant find the top left corner, so it doesnt even know there is a code here.';
  } else if (check_corner(pad, qr.size - 4, 3) == false) {
    words = "dead. a scanner cant find the top right corner, so it doesnt even know there is a code here."
  } else if (check_corner(pad, 3, qr.size - 4) == false) {
    words = 'dead. a scanner cant find the bottom left corner, so it doesnt even know there is a code here.';
  } else if (result == "BAD FORMAT") {
    words = "dead. it cant read the squares that say which mask and level it uses.";
} else if (result == "BAD BYTES") {
    words = "dead. " + wrong + " of the " + all + " bytes are wrong and it cant fix that many.";
  } else if (wrong == 1) {
    words = 'still says "' + result + '". 1 of the ' + all + " bytes is wrong and it fixed it."
    cls = "says ok";
  } else if (wrong > 1) {
    words = 'still says "' + result + '". ' + wrong + " of the " + all + " bytes are wrong and it fixed all of them."
    cls = "says ok";
  } else {
    words = 'it says "' + result + '".';
    cls = "says ok";
  }
  pad.says.textContent = words;
  pad.says.className = cls;

  // the bars
  var limit = Math.floor(get_extra(qr.level, qr.v) / 2)
  var html = "";
  for (var i = 0; i < list.length; i++) {
    var p = (list[i] / limit) * 100;
    if (p>100) {
      p=100;
    }
    if (list[i] > limit) {
      html = html + '<div class="meter over"><div style="width: ' + p + '%"></div></div>';
    } else {
      html = html + '<div class="meter"><div style="width: ' + p + '%"></div></div>';
    }
  }
  pad.meters.innerHTML = html;
  showPad(pad);
}

function showPad(pad) {
  var ctx = pad.canvas.getContext("2d");
  ctx.drawImage(pad.canvas2, 0, 0);
  if (pad.check.checked == true && pad.seen != null) {
  ctx.fillStyle = red;
    for (var y = 0; y < pad.qr.size; y++) {
      for (var x = 0; x < pad.qr.size; x++) {
        if (pad.seen[y][x] != pad.qr.squares[y][x]) {
          ctx.fillRect((x + 4.2) * pad.scale, (y + 4.2) * pad.scale, pad.scale * 0.6, pad.scale * 0.6)
        }
      }
    }
  }
}

var pad1 = makePad(document.getElementById("hero"));
loadPad(pad1, makeQR("nice try, i still work", "H", 1))


// ------------ parts ------------

var partsQR = makeQR("every square has a job", "M", 1);
var partsKinds = getLayout(partsQR.v).kinds;
var partsCanvas = document.querySelector("#parts canvas");
var partsBox = document.querySelector("#parts .choices");
partsBox.innerHTML =
  '<button type="button" onclick="pickPart(\'corner\', 0)">Corners</button>' +
  '<button type="button" onclick="pickPart(\'align\', 1)">Small square</button>' +
  '<button type="button" onclick="pickPart(\'timing\', 2)">Dotted lines</button>' +
  '<button type="button" onclick="pickPart(\'format\', 3)">Settings</button>' +
  '<button type="button" onclick="pickPart(\'data\', 4)">Data</button>' +
     '<button type="button" onclick="pickPart(\'edge\', 5)">White edge</button>';

function pickPart(name, number) {
  for (var i = 0; i < 6; i++) {
    if (i == number) {
      partsBox.children[i].setAttribute("aria-pressed", "true");
    } else {
      partsBox.children[i].setAttribute("aria-pressed", "false");
    }
  }
 var ctx = start_canvas(partsCanvas, partsQR.size, 8)
  for (var y = 0; y < partsQR.size; y++) {
    for (var x = 0; x < partsQR.size; x++) {
      if (partsKinds[y][x] == name) {
        if (partsQR.squares[y][x] == 1) {
          ctx.fillStyle = '#2438d6'
        } else {
          ctx.fillStyle = "#d5dafc";
           }
       } else {
        if (partsQR.squares[y][x] == 1) {
          ctx.fillStyle = '#c9d1cc';
        } else {
          ctx.fillStyle = "#fff";
        }
      }
      ctx.fillRect((x + 4) * 8, (y + 4) * 8, 8, 8);
    }
  }
  var words = ''
  if (name == 'corner') {
     words = "so this is basically how a scanner finds the code. if you go across the middle of one, the stripes are 1, 1, 3, 1 and 1 squares wide, and that almost never happens by accident. there are only three of them, so it also knows which way is up.";
  }
  if (name == "align") {
    words = 'this one helps when the code is bent, or when you take the photo from the side. really small codes dont have it, and big ones have lots of them.';
  }
  if (name == 'timing') {
       words = 'these just go dark, light, dark, light between the corners. the scanner counts them, so it knows how big one square is and how many there are.'
  }
  if (name == "format") {
    words = "these say which level and which mask the code uses. the scanner cant read anything without them, so they are in there two times.";
  }
  if (name == 'data') {
     words = 'everything else is your message and the extra bytes. this is the only part that can really fix itself, so its the best place to draw.';
  }
  if (name == 'edge') {
    words = "the empty space around it is a part too. it has to be 4 squares wide, so the scanner knows where the code ends. people cut this off all the time."
    var w = partsCanvas.width;
    ctx.fillStyle = "#aab4f7";
    ctx.fillRect(0, 0, w, 32);
    ctx.fillRect(0, w - 32, w, 32)
       ctx.fillRect(0, 0, 32, w);
    ctx.fillRect(w - 32, 0, 32, w);
     }
   document.querySelector("#parts .note").textContent = words
}
pickPart("corner", 0);

partsCanvas.onclick=function (e) {
  var rect = partsCanvas.getBoundingClientRect();
  var x = Math.floor(((e.clientX - rect.left) / rect.width) * (partsQR.size + 8)) - 4;
  var y = Math.floor(((e.clientY - rect.top) / rect.height) * (partsQR.size + 8)) - 4;
  var name = "edge"
  if (x >= 0 && y >= 0 && x < partsQR.size && y < partsQR.size) {
    name = partsKinds[y][x];
  }
 if (name == "corner") { pickPart("corner", 0); }
  if (name == "align") { pickPart("align", 1); }
  if (name == "timing") { pickPart("timing", 2); }
  if (name == "format") { pickPart("format", 3); }
  if (name == "data") { pickPart("data", 4); }
  if (name == "edge") { pickPart("edge", 5); }
};


// ------------ message ------------

var fillInput = document.querySelector("#fill input[type=text]")
var fillSlider = document.querySelector('#fill input[type=range]');
var fillLetters = document.querySelector("#fill .letters");
var fillCanvas = document.querySelector('#fill canvas');
var fillChars = [];
var fillStarts = []
var fillLens = [];
var fill_picked = 0;
var fillQR = null;

function changeFill() {
  fillChars = [];
  fillStarts = [];
  fillLens=[];
  var place = 0;
  var word = "";
  // Array.from because emojis break with a normal loop
  var list = Array.from(fillInput.value);
  for (var i = 0; i < list.length; i++) {
    var len = new TextEncoder().encode(list[i]).length;
    if (place + len > 14) {
      break;
    }
    fillChars.push(list[i]);
    fillStarts.push(place);
    fillLens.push(len)
    place = place + len;
       word=word + list[i];
  }
  if (fill_picked > fillChars.length - 1) {
    fill_picked = fillChars.length - 1;
  }
  if (fill_picked < 0) {
       fill_picked = 0;
  }
 fillQR = makeQR(word, "M", 1);
   fillLetters.innerHTML = "";
  for (var i = 0; i < fillChars.length; i++) {
    var b = document.createElement("button");
    b.type = "button";
    b.textContent = fillChars[i];
    if (fillChars[i] == " ") {
      b.setAttribute("aria-label", "space")
    }
     b.setAttribute('onclick', 'fill_picked = ' + i + '; DrawFill()');
    fillLetters.appendChild(b);
  }
  DrawFill();
}

function DrawFill() {
  var lay = getLayout(1)
  var m = drawQR(fillQR, -1);
  var ctx=start_canvas(fillCanvas, 21, 10);
  // everything that isnt data
  for (var y = 0; y < 21; y++) {
    for (var x=0; x<21; x++) {
      if (lay.kinds[y][x] != 'data' && m[y][x] == 1) {
        ctx.fillStyle = "#dde3df";
        ctx.fillRect((x + 4) * 10, (y + 4) * 10, 10, 10);
      }
    }
  }
  var used=0;
  for (var i = 0; i < fillLens.length; i++) {
    used=used + fillLens[i];
  }
  var from = -1;
  var to = -1;
  if (fillChars.length > 0) {
  from = 12 + fillStarts[fill_picked] * 8;
   to = from + fillLens[fill_picked] * 8;
  }
  for (var i = 0; i < 208; i++) {
    var x = lay.path[i][0]
    var y = lay.path[i][1];
    var light = "#d5dafc";
    var dark = "#2438d6";
    if (i < 12) {
      light = "#eceeed";
      dark = "#8a958f"
    } else if (i >= 128) {
      light = '#fbded7';
      dark = "#e0401c";
    } else if (i >= 12 + used * 8) {
      light = "#f0f2f1";
      dark = "#c3cbc6";
    }
    if (i >= from && i < to) {
      light = '#ffe08a';
      dark = "#14201b";
    }
    if (i >= fillSlider.value) {
         light = "#f3f5f4";
      dark = "#f3f5f4";
    }
    if (m[y][x]==1) {
      ctx.fillStyle = dark
    } else {
     ctx.fillStyle = light
    }
    ctx.fillRect((x + 4) * 10, (y + 4) * 10, 10, 10);
     }

  for (var i = 0; i < fillLetters.children.length; i++) {
    if (i == fill_picked) {
      fillLetters.children[i].setAttribute("aria-pressed", "true");
    } else {
      fillLetters.children[i].setAttribute("aria-pressed", "false");
    }
  }
var words = "type something first.";
  if (fillChars.length > 0) {
    var bytes=new TextEncoder().encode(fillChars[fill_picked])
    var nums = ""
    var bits = "";
    for (var i = 0; i < bytes.length; i++) {
      if (i>0) {
        nums = nums + ", ";
        bits = bits + ' '
      }
      nums = nums + bytes[i]
      bits = bits + toBits(bytes[i])
    }
    words = '"' + fillChars[fill_picked] + '" is ' + nums + ", or " + bits + " in squares.";
  }
  document.querySelector("#fill .note").textContent = words;
}

fillInput.oninput=changeFill;
fillSlider.oninput = DrawFill;
changeFill();


// ------------ line ------------

var points = [8, 7, 6, 5, 4, 3];
var svg = document.querySelector("#line svg");
var html = "";
for (var i = 0; i <= 10; i++) {
  html = html + '<line x1="20" x2="580" y1="' + (280 - i * 26) + '" y2="' + (280 - i * 26) + '" stroke="#e6ebe8"/>';
}
html = html + '<line id="theLine" stroke="#2438d6" stroke-width="4"/>';
for (var i=0; i<6; i++) {
  html = html + '<g class="dot" tabindex="0" role="slider" aria-valuemin="0" aria-valuemax="10" aria-label="Point ' + (i + 1) + '" onpointerdown="this.setPointerCapture(event.pointerId)" onpointermove="moveDot(event, this, ' + i + ')" onkeydown="keyDot(event, ' + i + ')">' +
    '<circle r="30" fill="transparent"/><circle r="17"/><text text-anchor="middle" y="6" fill="#fff" font-size="17" font-weight="600"></text></g>';
}
svg.innerHTML = html;

function setDot(i, v) {
  if (v<0) {
    v = 0;
  }
if (v > 10) {
    v = 10;
  }
  points[i] = v;
  drawDots()
}

function moveDot(e, dot, i) {
  if (dot.hasPointerCapture(e.pointerId)) {
    var rect = svg.getBoundingClientRect();
    setDot(i, Math.round((280 - ((e.clientY - rect.top) / rect.height) * 300) / 26));
  }
}

function keyDot(e, i) {
    if (e.key == "ArrowUp" || e.key == "ArrowRight") {
        e.preventDefault();
        setDot(i, points[i] + 1);
    }
    if (e.key == 'ArrowDown' || e.key == 'ArrowLeft') {
        e.preventDefault();
        setDot(i, points[i] - 1);
    }
}

function resetDots() {
  points = [8, 7, 6, 5, 4, 3];
  drawDots();
}

function lineAt(a, b, i) {
  return points[a] + ((points[b] - points[a]) * (i - a)) / (b - a);
}

function drawDots() {
  // try every pair of points
  var found = false;
  var bestA = 0;
  var bestB = 0;
  var agree = 0;
  for (var a = 0; a < 6; a++) {
    for (var b = a + 1; b < 6; b++) {
      if (found == false) {
         var count=0;
        for (var i = 0; i < 6; i++) {
          if (Math.abs(points[i] - lineAt(a, b, i)) < 0.000000001) {
            count = count + 1;
          }
       }
        if (count >= 4) {
          found = true;
         bestA = a;
          bestB = b;
          agree = count;
        }
      }
    }
   }
  var dots = document.querySelectorAll("#line .dot");
  for (var i = 0; i < 6; i++) {
    dots[i].setAttribute("transform", "translate(" + (50 + i * 100) + " " + (280 - points[i] * 26) + ")");
    dots[i].setAttribute("aria-valuenow", points[i])
    var c = '#7b8781';
    if (found == true) {
      if (Math.abs(points[i] - lineAt(bestA, bestB, i)) < 0.000000001) {
        c = '#2438d6';
      } else {
        c = '#e0401c';
      }
    }
    dots[i].children[1].setAttribute("fill", c)
    dots[i].children[2].textContent = points[i];
  }
  var line = document.getElementById("theLine");
  var words = "";
  if (found == false) {
    line.setAttribute("visibility", "hidden");
    words = "there is no line that goes through 4 of these, so it has no idea what the numbers were.";
  } else {
    var first=lineAt(bestA, bestB, 0);
    var last = lineAt(bestA, bestB, 5);
    line.setAttribute('visibility', 'visible');
    line.setAttribute("x1", 50);
    line.setAttribute("x2", 550);
    line.setAttribute("y1", 280 - first * 26);
    line.setAttribute("y2", 280 - last * 26)
    words = 'the numbers are ' + Number(first.toFixed(1)) + ' and ' + Number(last.toFixed(1)) + '. ';
   if (agree == 6) {
      words = words + "all 6 points are on the line.";
    }
    if (agree == 5) {
      words = words + "it found 1 wrong point and ignored it.";
    }
     if (agree == 4) {
      words = words + "it found 2 wrong points and ignored them.";
    }
    if (first != 8 || last != 3) {
      words = words + " that is not what i sent, but you moved so many that it believed you.";
    }
  }
  document.querySelector("#line .note").textContent = words;
}
drawDots();


// ------------ stain ------------

var stainLevel = "M";
var stainQR = null;
var stainList1=[];
var stainList2 = [];
var StainSlider = document.querySelector("#stain input");

function mixUp(list) {
  var out = list.slice();
  for (var i = out.length - 1; i > 0; i--) {
    var j=Math.floor(Math.random()*(i + 1))
    var temp = out[i];
    out[i] = out[j];
    out[j] = temp;
  }
  return out;
}

function newStain() {
  stainQR = makeQR('which one dies first?', stainLevel, 4);
  var path = getLayout(stainQR.v).path;
   var middle = [];
  for (var i = 0; i < path.length; i++) {
  if (path[i][0] > 9 && path[i][1] > 9 && path[i][0] < stainQR.size - 9 && path[i][1] < stainQR.size - 9) {
      middle.push(path[i])
    }
  }
  var c = mixUp(middle)[0];
  stainList1=path.slice();
  stainList1.sort(function (a, b) {
    return Math.hypot(a[0] - c[0], a[1] - c[1]) - Math.hypot(b[0] - c[0], b[1] - c[1])
  });
  stainList2 = mixUp(path);
  drawStain();
}

function drawStain() {
  document.querySelector("#stain output").textContent = StainSlider.value
  drawStain2(0, stainList1)
  drawStain2(1, stainList2)
}

function drawStain2(n, list) {
  var canvas = document.querySelectorAll('#stain canvas')[n];
  var p = document.querySelectorAll('#stain .verdict')[n];
  var ctx = start_canvas(canvas, stainQR.size, 8);
  // copy the squares or it breaks the real one
var m=JSON.parse(JSON.stringify(stainQR.squares));
  for (var y = 0; y < stainQR.size; y++) {
    for (var x=0; x<stainQR.size; x++) {
      if (m[y][x] == 1) {
        ctx.fillStyle = "#14201b"
        ctx.fillRect((x + 4) * 8, (y + 4) * 8, 8, 8);
      }
    }
  }
  for (var i = 0; i < StainSlider.value; i++) {
    var x = list[i][0];
    var y=list[i][1];
    if (m[y][x] == 1) {
      m[y][x] = 0;
      ctx.fillStyle = '#f9c9bd';
    } else {
      m[y][x] = 1;
      ctx.fillStyle = '#e0401c';
    }
    ctx.fillRect((x + 4)*8, (y + 4)*8, 8, 8);
  }
  var wrong = AddUp(countWrong(stainQR, m))
  var result = readQR(m);
 if (result == 'BAD FORMAT' || result == 'BAD BYTES') {
    p.textContent = "dead, " + wrong + " of " + stainQR.stream.length + " bytes wrong";
    p.className = "verdict broken"
  } else {
    p.textContent = "works, " + wrong + " of " + stainQR.stream.length + " bytes wrong";
    p.className = "verdict ok";
  }
}

var stainBox = document.querySelector('#stain .choices');
stainBox.innerHTML =
  '<button type="button" aria-pressed="false" onclick="pickStain(\'L\', 0)">L, a little</button>' +
  '<button type="button" aria-pressed="true" onclick="pickStain(\'M\', 1)">M, medium</button>' +
  '<button type="button" aria-pressed="false" onclick="pickStain(\'Q\', 2)">Q, a lot</button>' +
  '<button type="button" aria-pressed="false" onclick="pickStain(\'H\', 3)">H, the most</button>';
function pickStain(level, number) {
    stainLevel = level;
    for (var i = 0; i < 4; i++) {
        if (i == number) {
            stainBox.children[i].setAttribute('aria-pressed', 'true');
        } else {
            stainBox.children[i].setAttribute('aria-pressed', 'false');
        }
   }
    newStain()
}
StainSlider.oninput = drawStain
newStain()


// ------------ masks ------------

var maskQR = makeQR("aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa", "L", 1);
var maskBox = document.querySelector("#mask .choices");
maskBox.innerHTML =
    '<button type="button" onclick="pickMask(-1)">No mask</button>' +
    '<button type="button" onclick="pickMask(0)">0</button>' +
    '<button type="button" onclick="pickMask(1)">1</button>' +
    '<button type="button" onclick="pickMask(2)">2</button>' +
    '<button type="button" onclick="pickMask(3)">3</button>' +
    '<button type="button" onclick="pickMask(4)">4</button>' +
    '<button type="button" onclick="pickMask(5)">5</button>' +
    '<button type="button" onclick="pickMask(6)">6</button>' +
    '<button type="button" onclick="pickMask(7)">7</button>';

function pickMask(mask) {
  for (var i = 0; i < 9; i++) {
    if (i == mask + 1) {
      maskBox.children[i].setAttribute("aria-pressed", "true");
    } else {
      maskBox.children[i].setAttribute("aria-pressed", "false");
     }
  }
  var m=drawQR(maskQR, mask)
  var ctx = start_canvas(document.querySelector("#mask canvas"), maskQR.size, 8);
  for (var y = 0; y < maskQR.size; y++) {
    for (var x = 0; x < maskQR.size; x++) {
      if (m[y][x]==1) {
      ctx.fillStyle = "#14201b";
        ctx.fillRect((x + 4) * 8, (y + 4) * 8, 8, 8)
      }
    }
  }
  var words = 'mask ' + mask + ' looks different, but it still says the same thing and you can scan it.';
  if (mask == -1) {
    words = 'this is what it looks like with no mask. you cant scan this one, because your phone would try to flip the squares back and they were never flipped.';
  }
  if (mask == maskQR.mask) {
    words = 'mask ' + mask + ' looks the least weird, so this is the one an app would pick for you.';
  }
  document.querySelector("#mask .note").textContent = words;
}
pickMask(-1);


// ------------ make your own ------------

var pad2 = makePad(document.querySelector("#own .pad"))
var ownInput = document.querySelector("#own input[type=text]");
var OwnLevel = "H";
var ownBox = document.querySelector("#own .choices");
// copied from the stain one
ownBox.innerHTML =
  '<button type="button" aria-pressed="false" onclick="pickOwn(\'L\', 0)">L, a little</button>' +
  '<button type="button" aria-pressed="false" onclick="pickOwn(\'M\', 1)">M, medium</button>' +
     '<button type="button" aria-pressed="false" onclick="pickOwn(\'Q\', 2)">Q, a lot</button>' +
  '<button type="button" aria-pressed="true" onclick="pickOwn(\'H\', 3)">H, the most</button>'
function pickOwn(level, number) {
  OwnLevel = level;
  for (var i = 0; i < 4; i++) {
    if (i == number) {
      ownBox.children[i].setAttribute("aria-pressed", "true");
    } else {
      ownBox.children[i].setAttribute('aria-pressed', 'false')
    }
  }
  change_own();
}

function change_own() {
    var text = ownInput.value;
    if (text == "") {
       text = " ";
    }
    var qr = makeQR(text, OwnLevel, 1);
    if (qr == null) {
        pad2.says.textContent = "that is too long for this level. make it shorter or pick a lower one.";
        pad2.says.className = "says broken";
    } else {
        loadPad(pad2, qr)
    }
}

function savePicture() {
  var a = document.createElement('a')
  a.download = "my-qr-code.png";
  a.href = pad2.canvas2.toDataURL("image/png");
  a.click(); // click it
}

ownInput.oninput = change_own;
change_own();

/* old version
function changeOwnOld() {
  alert(ownInput.value);
}
*/

// var pad3 = makePad(document.getElementById("pad3"));  // maybe 3 pads??

console.log("IT WORKS");
