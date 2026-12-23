// OLD DONT USE
// random squares, looks like a qr code but its not one lol
var c = document.getElementById("c")
var ctx = c.getContext('2d');
for (var x = 0; x < 21; x++) {
for (var y = 0; y < 21; y++) {
    if (Math.random() > 0.5) {
      ctx.fillRect(x * 10, y * 10, 10, 10) // draws a square
    }
}
}
