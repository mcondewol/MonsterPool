// Estado de la partida y acceso al canvas. Lo comparten el resto de los archivos.
var $ = (id) => document.getElementById(id);
var canvas = $("screen3");
var gl = canvas.getContext("webgl", { antialias: true, alpha: true });

var prog, truck, arena;
var items = [];
var verts = [];

var state = "menu";
var s = 0;
var lane = 0;
var y = 0;
var z = 0;
var vz = 0;
var points = 0;
var hp = 3;
var clock = 0;
var tilt = 0;
var last = 0;
var flash = 0;
var boost = 0;
var slow = 0;
var hurt = 0;
var vy = 0;
var kick = 0;
var sway = 0;
var nose = 0;
var camSide = 0;
var bumpCool = 0;
var shield = false;
var power = null;
var playerStyle = 0;
var claws, shellMesh, puddleMesh;
var rivals = [];
var shells = [];
var drops = [];
var audio, motor, gain;

var red = [0.91, 0.09, 0.08];
var coal = [0.105, 0.115, 0.16];
var cream = [0.97, 0.93, 0.81];
var gold = [1, 0.79, 0.06];
