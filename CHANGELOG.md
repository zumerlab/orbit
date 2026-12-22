### Changelog

All notable changes to this project will be documented in this file. 

#### [v3.9.0](https://github.com/zumerlab/orbit/compare/v3.8.0...v3.9.0)

> 22 December 2026

**Features**

- --o-track, --o-trail and --o-zoom-grow work without o-render, and a painted ring with thousands of dots is one picture [`8b6d769`](https://github.com/zumerlab/orbit/commit/8b6d769faf94ad11f90e6268f430e281d098680c)
- what does nothing says so in the console, with what to write instead [`a6d3e37`](https://github.com/zumerlab/orbit/commit/a6d3e37a0bf3389da2684b29dadd630aef993352)

**Docs**

- say who drives in the synchronized rings, and run the site and the Lab on the current build [`4021bf8`](https://github.com/zumerlab/orbit/commit/4021bf822c0055402eb4f66b44f7b07c774aef69)
- search the site with /, Ctrl+K or the button in the header [`d36bd81`](https://github.com/zumerlab/orbit/commit/d36bd81368e1a90848e35d31f8750f79f19c1046)
- the size of the runtime [`73d7369`](https://github.com/zumerlab/orbit/commit/73d736969d0c824b08da7e6613d298a04a7f6fb7)

#### [v3.8.0](https://github.com/zumerlab/orbit/compare/v3.7.0...v3.8.0)

> 22 December 2026

**Features**

- o-render="canvas" paints the marks of a ring, so thousands of them can move [`1882e85`](https://github.com/zumerlab/orbit/commit/1882e85e0c9797e82f54ddd87e516ba9489dd38c)
- o-travel takes satellites along the curve of their lane, and --o-trail draws where they come from [`c650843`](https://github.com/zumerlab/orbit/commit/c650843b27280a05c90d9ff639d52640f2aa177e)
- the camera pans, follows a mark with o-look and zooms without a limit [`1caa16d`](https://github.com/zumerlab/orbit/commit/1caa16d9aba33b9d92500b5095a647cbc1502041)
- a painted ring paints the systems in its satellites [`4ab98e4`](https://github.com/zumerlab/orbit/commit/4ab98e4380473a4fd0275fee355fe2f44fc50a02)

**Fixes**

- a painted ring follows a paused clock that a control moves [`9446f98`](https://github.com/zumerlab/orbit/commit/9446f98652302fee19055df7c2e33c8e8569dca2)
- a canvas that fails to paint no longer leaves Orbit waiting [`234710d`](https://github.com/zumerlab/orbit/commit/234710d32f1ff1545eae1995fe7801f3e0aefd3d)

**Performance**

- a painted ring that only fades or opens keeps its marks in place [`7692dbf`](https://github.com/zumerlab/orbit/commit/7692dbfd45d442d5f2d179240c040a8254bf70ad)
- only rings count their marks in CSS, so crowded rings draw in half the time [`7d048f6`](https://github.com/zumerlab/orbit/commit/7d048f69db2c02143505b9c9368f360a6b41a2f7)

**Docs**

- clarify Orbit geometry and simplify interactive examples [`5f364a0`](https://github.com/zumerlab/orbit/commit/5f364a02c3f991b597d45fd4e109bed0a4904c09)
- a Lab for experiments, starting with 26,000 primes [`9c30ce6`](https://github.com/zumerlab/orbit/commit/9c30ce67b74b429ff16f6978e7a783b7b264285a)
- document the camera's pan and look, satellites that travel and rings painted on a canvas [`b2082eb`](https://github.com/zumerlab/orbit/commit/b2082ebc12d6022e91328ac366815f25a2485b90)
- the Lab links to the docs of what it uses [`da79cf9`](https://github.com/zumerlab/orbit/commit/da79cf9e8233ea801aaf0b7890787ce6962e71bb)

#### [v3.7.0](https://github.com/zumerlab/orbit/compare/v3.4.0...v3.7.0)

> 21 December 2026

**Breaking changes**

- a container splits a partial range as a ring does, and takes .fit-range [`f0862bc`](https://github.com/zumerlab/orbit/commit/f0862bc058560fc3a98accff147bf88b9a7e2902)
- o-reset takes a timed lane back to its start [`414e9b4`](https://github.com/zumerlab/orbit/commit/414e9b4194cb530ce653fd3b88f538d86094be94)
- o-progress fills counterclockwise on a .ccw ring, and at-value follows it [`3118a39`](https://github.com/zumerlab/orbit/commit/3118a395e1ac7f54604c71324bc7852524871de4)

**Features**

- o-camera names what the visitor turns by hand, and tells each change of the view [`b266f42`](https://github.com/zumerlab/orbit/commit/b266f423885d87f7c8583cf34f98df7de78991c4)
- o-progress on its own is a gauge in one tag [`5691590`](https://github.com/zumerlab/orbit/commit/5691590a9f394a53c8bdf806852d1cd9d8590132)
- o-bind writes the value of an arc or a progress band, and --o-* properties [`730aa07`](https://github.com/zumerlab/orbit/commit/730aa07a3b0312c4bb08c65a5468deda6aefed05)
- a named o-progress is a progress bar to screen readers, and a needle follows the value [`09e4760`](https://github.com/zumerlab/orbit/commit/09e4760b0eb1c0405d2ce44a62ad63cfa3aa8999)
- content needs no capsule, and the development build checks structure everywhere [`1816913`](https://github.com/zumerlab/orbit/commit/18169136d5b2c211b48e41b922ea9b6c50785e6d)
- o-yaw and o-pitch take CSS angles [`55f2ce4`](https://github.com/zumerlab/orbit/commit/55f2ce46d9d89293af9656be6bbdbe12bd25863d)
- one element can be both the universe and its gravity spot [`4406f85`](https://github.com/zumerlab/orbit/commit/4406f8508514157e6ff18a2c3cb5fbb07dfad78b)

**Fixes**

- load and draw on pages with a strict Content-Security-Policy or Trusted Types [`be04eba`](https://github.com/zumerlab/orbit/commit/be04eba13ff4d384608b8a25630c09d95b50b5a6)
- draw arcs correctly on counterclockwise rings, core lanes, quarter alignments and right-to-left pages [`13ea914`](https://github.com/zumerlab/orbit/commit/13ea91480a06c1811fbd491f51a09c214c0b8e77)
- hidden hides Orbit elements and gives their slot to the siblings [`19c2fa4`](https://github.com/zumerlab/orbit/commit/19c2fa46ef671ef40cfd253cd9f9f63484695227)
- nested systems start over and tilted lanes turn in their own plane [`3b75207`](https://github.com/zumerlab/orbit/commit/3b75207bf8d2eb0502ddf1cfc50a8bb4183833d8)
- an o-camera scene keeps its view when a framework rewrites its class or style [`2beaade`](https://github.com/zumerlab/orbit/commit/2beaade21769acf0fe3c6cc52f2ed9c09ea0db7c)
- a layout comes back by itself after a morph or a style binding strips it [`00f306c`](https://github.com/zumerlab/orbit/commit/00f306c97ba89162d0beec1d4c9bdd9c11d68b87)
- copies made by o-repeat keep labels and controls pointing at their own elements [`88f20ee`](https://github.com/zumerlab/orbit/commit/88f20eea82cdcdadb334a4d2b3bba69b79affbbf)
- CDN snippets load the release they describe [`d1d8f63`](https://github.com/zumerlab/orbit/commit/d1d8f633b89422104ebb9da65d6069bd925a7355)
- let people type in fields bound with o-bind [`f1881f1`](https://github.com/zumerlab/orbit/commit/f1881f1ed757a0999d37ff1ae065c2187c4135ef)
- an angle class that does nothing says why, also on a container and on the elements of a ring [`1727be3`](https://github.com/zumerlab/orbit/commit/1727be3c2c10f17825cab977819efeef04382bfc)
- require('@zumer/orbit') returns Orbit and the elements [`53e922d`](https://github.com/zumerlab/orbit/commit/53e922dab4956e7ebf95e8539dc4f5dee27cc239)
- an element that fails to draw no longer blocks the rest of the page [`5672765`](https://github.com/zumerlab/orbit/commit/5672765be5ba622dce325d450e47a8bfebeafba0)
- lines and aims follow animations started with element.animate() [`d76b9fd`](https://github.com/zumerlab/orbit/commit/d76b9fd360a18ac26440e2511e6757197dc9afe0)
- arcs and progress write nothing on a parent that is not a ring [`75d265d`](https://github.com/zumerlab/orbit/commit/75d265d8100289e94b7e200ed376ad6e68a3d7bc)
- say why an o-layout does nothing, and stop a false warning in shadow roots [`bcf2ea8`](https://github.com/zumerlab/orbit/commit/bcf2ea8a2ec122a0dcbaecfb554e1a53b96b04ce)
- take back what a ring wrote on a child that is hidden or has left it [`77b7760`](https://github.com/zumerlab/orbit/commit/77b776038082028f4f472cd4fe4eb75e2d03e3ee)
- a line inside an o-layout="orbit" container takes no place among its items [`a4eafcf`](https://github.com/zumerlab/orbit/commit/a4eafcf85c463286384bf7e6ce82982849541270)
- 216 marks form a cube of six on a side in WebKit, not seven with a level half empty [`5faf272`](https://github.com/zumerlab/orbit/commit/5faf272ffca81fbb4fa4bbf43eb97b2279e514e2)
- .dev-orbit checks the labels placed directly in a satellite [`f005509`](https://github.com/zumerlab/orbit/commit/f0055099cf8832294c6940237f76efc71129d414)
- a ring placed directly in a satellite says it needs a gravity spot [`9529cd7`](https://github.com/zumerlab/orbit/commit/9529cd787c0dc896acd31dfcbdd8f6f331a7cec8)
- the force layout leaves the center, the value marker and hidden satellites alone [`8f591ab`](https://github.com/zumerlab/orbit/commit/8f591aba7cb15ec5ab62b79eb9870103f47f9fc3)
- keep arcs drawn after a framework re-renders the whole document [`7a9d96a`](https://github.com/zumerlab/orbit/commit/7a9d96a064929d59f1b8bdfe67bd2ef02cd6d7bf)
- the spin-lock hint says what a capsule does there [`1be7dd7`](https://github.com/zumerlab/orbit/commit/1be7dd7c4ec56316930b263ca3687ffabeac3409)
- Orbit.refresh() draws changes made just before it [`2388151`](https://github.com/zumerlab/orbit/commit/2388151aa57fb2e342bf8cf28acf718ad5734261)
- an arc outside a ring says why it shows nothing [`bb6a02d`](https://github.com/zumerlab/orbit/commit/bb6a02df4febc4da4d25789a29a42d4e047e65d3)
- follow media, disabled and href changes on a stylesheet [`ec77625`](https://github.com/zumerlab/orbit/commit/ec776257ece430ac06580b7180d942939d6d17b7)

**Performance**

- redraw only what a change reaches [`6067cc2`](https://github.com/zumerlab/orbit/commit/6067cc2337f3b751dcee1fd72468811d3622c4d0)
- draw each arc and progress band once when the page loads [`bf95be5`](https://github.com/zumerlab/orbit/commit/bf95be569cefd54a487f6ea99c69f5c6e93e2108)
- resolve each calc() expression once [`8c1a921`](https://github.com/zumerlab/orbit/commit/8c1a9211dbb68aa5cf70dc8aa2dbd5445c7e4ef6)
- the stylesheet is a fifth smaller [`46e4dce`](https://github.com/zumerlab/orbit/commit/46e4dce7e04feaba40dd1761bcc28c00c0dec2d7)
- a new color draws nothing again [`98aaee9`](https://github.com/zumerlab/orbit/commit/98aaee99863430b8c9d0cc21dc3480c77aed39c8)
- a page without Orbit elements costs nothing to watch [`db23131`](https://github.com/zumerlab/orbit/commit/db23131ad2e15dfe723252a4f5d6e0527ce0d3f0)



#### [v3.4.0](https://github.com/zumerlab/orbit/compare/v3.3.0...v3.4.0)

> 20 December 2026

**Features**

- compose spatial layouts and bind scene playback to native controls [`185829a`](https://github.com/zumerlab/orbit/commit/185829a980dd8afdfc4fb982f00e5944712158b3)

**Docs**

- simplify Swarm, Filament and molecular models with declarative scenes [`88dd37b`](https://github.com/zumerlab/orbit/commit/88dd37b59abcba465e3b2730e6cdd85e5b83ece7)

**Chores**

- remove the GitHub Actions test workflow [`8506c7a`](https://github.com/zumerlab/orbit/commit/8506c7a5baa8218a3ee5dad9874d8dfc679d56c7)

#### [v3.3.0](https://github.com/zumerlab/orbit/compare/v3.2.0...v3.3.0)

> 20 December 2026

**Features**

- add a cube layout and unfold its columns into a grid [`9f7d8c1`](https://github.com/zumerlab/orbit/commit/9f7d8c1995d186710481813752d9623bb0bfb614)

**Docs**

- simplify drone choreography and share playback controls [`6341707`](https://github.com/zumerlab/orbit/commit/6341707256bea3b2e043d0737c48049896e2f1f8)

#### [v3.2.0](https://github.com/zumerlab/orbit/compare/v3.1.0...v3.2.0)

> 20 December 2026

**Features**

- support curve positions, arc midpoint anchors and repeated arc segments [`830d5ec`](https://github.com/zumerlab/orbit/commit/830d5ec267b481bb3de66889b6a2890400c15670)
- persist live edits and share isolated Orbit examples [`62096a4`](https://github.com/zumerlab/orbit/commit/62096a46c2cf723a3568b012b36f61855a72cee8)

**Docs**

- build spinning wireframe planets in the Orbit observatory [`#68`](https://github.com/zumerlab/orbit/pull/68)
- restore the Compare layouts label on the homepage [`#67`](https://github.com/zumerlab/orbit/pull/67)
- link Get started to the first editable layout [`#66`](https://github.com/zumerlab/orbit/pull/66)
- feature the observatory and organize all 73 examples in one searchable gallery [`d6c107a`](https://github.com/zumerlab/orbit/commit/d6c107a63495ca2ffc811ffa7ac5c8564e402777)
- unify the example gallery and add interactive Orbit 3 and molecular models [`0de5ad2`](https://github.com/zumerlab/orbit/commit/0de5ad2b005d77768317f373cbfd53a7c9b3d3d9)
- bring all 69 examples into the demos gallery and preserve shared links [`c1d15d7`](https://github.com/zumerlab/orbit/commit/c1d15d7023287324c3992d8c09ef71c5269ad681)
- add drone choreography and motion detector examples [`0a750ef`](https://github.com/zumerlab/orbit/commit/0a750ef534c6b9b8dd5c8a555e60ae82e4ebb49e)
- animate the homepage observatory, enable globe rotation and show radial layout on the social card [`ae5a7cd`](https://github.com/zumerlab/orbit/commit/ae5a7cd9ffb6c5748090dd83d2f210c70784d245)
- connect the four-link demo, social cards and editor regressions [`0149ad1`](https://github.com/zumerlab/orbit/commit/0149ad1c2cea7c8600d3b43694db2c4031ca4c07)
- start with four links and let readers control the slideshow [`0c5c90e`](https://github.com/zumerlab/orbit/commit/0c5c90e5a76b39f5e2c76e1aaeb3fa254cfe2d5e)
- generate the social card from the interactive observatory [`ba95d0b`](https://github.com/zumerlab/orbit/commit/ba95d0b95906a8fbc6c2b6bde9b0d0a789021d0c)
- open shared examples in a dedicated, unindexed playground [`21e9deb`](https://github.com/zumerlab/orbit/commit/21e9debb36dac73c38a6bfaf817e626cf7209b87)
- feature a single wireframe globe on the Orbit social card [`aa758de`](https://github.com/zumerlab/orbit/commit/aa758de1811af4dc377fa286845d3fbe98fd6632)
- double the meridians in the editable wireframe globe [`948e153`](https://github.com/zumerlab/orbit/commit/948e1539381eb517fbe3f40c56fefd0a099e3422)
- sweep the homepage camera across the orbital planes during playback [`9b73431`](https://github.com/zumerlab/orbit/commit/9b7343122acdd7fb090f011f4e401edd2ccb958e)
- sync Kit JSON diagnostics and explain how to repair status data [`ff3795b`](https://github.com/zumerlab/orbit/commit/ff3795be15fa90985cf8f23cbd14c2d1d3aa7dc8)
- tilt the homepage camera up and down as the planets orbit [`2fb1297`](https://github.com/zumerlab/orbit/commit/2fb1297d72264495e64baeff27551ce6186500fa)

**Other**

- Start with four links, make examples shareable and give readers control of the slideshow [`#65`](https://github.com/zumerlab/orbit/pull/65)

#### [v3.1.0](https://github.com/zumerlab/orbit/compare/v3.0.0...v3.1.0)

> 16 December 2026

**Features**

- add an optional SVG layout inspector and use Roboto across the Orbit site [`25c55b7`](https://github.com/zumerlab/orbit/commit/25c55b70ac33383cae0b45fa102f2e1ceee36a18)

**Docs**

- update the Orbit 3 migration guide for Orbit Kit [`#61`](https://github.com/zumerlab/orbit/pull/61)
- share Orbit 3 skills across Claude, Codex and ChatGPT [`e762d9f`](https://github.com/zumerlab/orbit/commit/e762d9f53d228e00e96dca50e12d7043ce19078c)
- test radial box distribution against Grid and Motion Path [`bf5d624`](https://github.com/zumerlab/orbit/commit/bf5d624b429f1e44930f8b67a5bd8c507b337edc)
- add a Coming from 2.x guide with an editable Orbit 3 gauge [`9f4d4c0`](https://github.com/zumerlab/orbit/commit/9f4d4c0bc14e95da575147b530562c33e4bc106e)
- use the Orbit 3 compatible Kit build in previews and copied pages [`8969c8c`](https://github.com/zumerlab/orbit/commit/8969c8ce14d59489de740bb4e641515f951cbd0c)
- show how to upgrade Orbit and Kit together from 2.x [`f54ebf8`](https://github.com/zumerlab/orbit/commit/f54ebf84aaf3cfb831b6a354bd81ff851190a362)
- prepare a focused CSSWG question with pinned examples [`6b934ad`](https://github.com/zumerlab/orbit/commit/6b934adf310072165e2848ecd36d79f24e0e732a)
- use the published Orbit Kit 2.2.0 package for npm and CDN installs [`d7028be`](https://github.com/zumerlab/orbit/commit/d7028be331a2968c39312533bf54b4e6ae1cc031)

**Chores**

- align bump and release with SnapDOM and compile on prepack [`#62`](https://github.com/zumerlab/orbit/pull/62)
- align release scripts with SnapDOM and compile on prepack [`5b0bce9`](https://github.com/zumerlab/orbit/commit/5b0bce94b7bc62e48425fbe2aeef57f041a4f4db)

#### [v3.0.0](https://github.com/zumerlab/orbit/compare/v2.3.1...v3.0.0)

> 16 December 2026

**Features**

- describe layout, motion and relationships with Orbit attributes [`af19710`](https://github.com/zumerlab/orbit/commit/af19710f522c47e250c8fd295461abbe6ae8e1db)
- add 3D layouts, camera controls, local picking and an interactive layout comparison [`c114054`](https://github.com/zumerlab/orbit/commit/c114054e464ebe0e244cff0c3e4f8b160e8a87aa)
- add native repeats, weighted spacing, polar helpers and Orbit layout tools [`bcb7f12`](https://github.com/zumerlab/orbit/commit/bcb7f12c92efe2dba7a80ae758fbd3f63e280932)
- lay out ordinary HTML children around a center alongside Flexbox and Grid [`90e4b54`](https://github.com/zumerlab/orbit/commit/90e4b5421bbdaccca1ecacda925112fa7b201e8a)

**Fixes**

- stabilize radial controls with padding, margins and percentage sizes [`9469181`](https://github.com/zumerlab/orbit/commit/9469181035d4e5477fe62961f940f8bd1305c2d3)
- keep aria-pressed in sync with live Orbit bindings [`cc7e2c9`](https://github.com/zumerlab/orbit/commit/cc7e2c91b16faf493863ac85167d58f8a9833581)
- keep the focused control visible when a radial menu wraps [`40a93af`](https://github.com/zumerlab/orbit/commit/40a93af21f4cbd6fb9deda81ab99f9b8271e51d2)
- release detached rings without undoing layouts in another root [`1a2f9a6`](https://github.com/zumerlab/orbit/commit/1a2f9a624a833979ce1d580d8803d9c9d35e2504)
- preserve live camera attributes and shadow control input [`8291e66`](https://github.com/zumerlab/orbit/commit/8291e66761b6e78067eb029a2bfe9d9facde3c0f)
- keep positioned controls inside radial menus [`1f5e6ab`](https://github.com/zumerlab/orbit/commit/1f5e6ab1cdb5de31c77f49dd4647f160d78ac6d3)
- expose source editor state and allow keyboard users to tab out [`d5130fe`](https://github.com/zumerlab/orbit/commit/d5130fe10dba85bd49d0985a5d10466547271a46)
- recenter radial controls when text direction changes [`75b81de`](https://github.com/zumerlab/orbit/commit/75b81de3cd64ee409998d6ebe21ca3276525d072)
- return focus to the source button on Escape [`74c45c2`](https://github.com/zumerlab/orbit/commit/74c45c274980e587e8f6485c5f0553e5c9f66044)

**Refactoring**

- keep the 3D camera in Orbit and leave view navigation to Zumly [`05cc81e`](https://github.com/zumerlab/orbit/commit/05cc81e9655ffc93331a084fe798433b47f0bb9b)

**Docs**

- format gallery styles for reading in the live editor [`fead731`](https://github.com/zumerlab/orbit/commit/fead731d567161077bfeb75a535d8e494e9579fd)
- add ten world clocks and ten radial dashboards with editable source [`8919861`](https://github.com/zumerlab/orbit/commit/8919861690ff7393c49670d9b53ca06954fd8ef3)
- make Orbit markup directly editable in all twenty gallery demos [`de5e599`](https://github.com/zumerlab/orbit/commit/de5e5996fcf1a2e1987048a2f50a240b4811f418)
- the home hero has an Orbit view, with a switch over it [`7dee2d7`](https://github.com/zumerlab/orbit/commit/7dee2d7ce6962f70ece77f4911f067ca71be0a0f)
- the Orbit view leads with the words, and the demo fills its disc [`c265386`](https://github.com/zumerlab/orbit/commit/c26538601dfc4be116a3130d017705f0f81ba51d)
- square corners across the site chrome [`89c1085`](https://github.com/zumerlab/orbit/commit/89c1085bea17a961ee4d58bb985d06e47e5f2ab0)
- SnapDOM joins the agent skills [`5e8816c`](https://github.com/zumerlab/orbit/commit/5e8816c900144e17fc9da30c65a87410a164c534)
- keep declarative controls within narrow mobile viewports [`155c41e`](https://github.com/zumerlab/orbit/commit/155c41e8c1fc510af7b7db12c108a8d2f1589e3e)
- show when to refresh a reconnected shadow tree [`2f37028`](https://github.com/zumerlab/orbit/commit/2f37028a6e2df3029bb2a2602398ae11256c1068)
- install the plugin in one command, and name the versions now published [`4c89615`](https://github.com/zumerlab/orbit/commit/4c896158dc820014a896cc710e01020c45f76f24)
- drop the never-star line from the agent skill and its page [`0281a53`](https://github.com/zumerlab/orbit/commit/0281a5361ef7c4659c703c46f92f5abe926270b4)
- wrap long inline code so pages do not scroll sideways on phones [`0fb25d3`](https://github.com/zumerlab/orbit/commit/0fb25d33015c1cf7e6bfa02b29393a260804eab2)

#### [v2.3.1](https://github.com/zumerlab/orbit/compare/v2.3.0...v2.3.1)

> 12 November 2026

**Fixes**

- text-anchor on a range="auto" arc placed with angle-N [`3c52f39`](https://github.com/zumerlab/orbit/commit/3c52f393bd86ae12634cbcb21f86fa1ad654344e)

**Docs**

- sitemap [`50ea54c`](https://github.com/zumerlab/orbit/commit/50ea54caa8f0509ee412589e8a37e20e3a7457cc)
- AI agents page, skill in llms.txt and README [`524cb0f`](https://github.com/zumerlab/orbit/commit/524cb0fdcfebbc5c67792470b03339b3e986a4ba)
- canonical link on every page, drop links to the retired 1.x docs [`989e7ea`](https://github.com/zumerlab/orbit/commit/989e7ea6f86e586b6d2ad062ad3deb092f04b48b)
- angle-N anchors auto arcs like from-N and start [`c92121e`](https://github.com/zumerlab/orbit/commit/c92121eac5889884a9c90d54ec2477bdab810b4b)
- link the Zumly and Pulse agent pages [`a6b9329`](https://github.com/zumerlab/orbit/commit/a6b93295f4c453cf7c58ed4fd58703e580b27bc6)

**Other**

- Add agent skill for Orbit and ship it in the npm package [`b6ce661`](https://github.com/zumerlab/orbit/commit/b6ce66165cd72cd22dfe468b0e63f123bcd87e6c)
- Add Claude Code plugin and marketplace manifests [`5d602cd`](https://github.com/zumerlab/orbit/commit/5d602cd910318650d7996ce678bc88793008971f)
- Name the plugin marketplace zumer, like the npm scope [`55a4140`](https://github.com/zumerlab/orbit/commit/55a4140dbf9dc1e3ccce7da872908738b28e30b9)

#### [v2.3.0](https://github.com/zumerlab/orbit/compare/v2.2.0...v2.3.0)

> 10 November 2026

**Features**

- flip="auto" on o-arc [`4141a20`](https://github.com/zumerlab/orbit/commit/4141a2045921c4d4264661cf291d5bd66902288a)

#### [v2.2.0](https://github.com/zumerlab/orbit/compare/v2.1.0...v2.2.0)

> 31 October 2026

**Features**

- `@zumer/orbit/properties` (`dist/orbit-properties.css`): only the five `@property` rules, for the page of an app that keeps `orbit.css` inside shadow roots and runs without the runtime. `@property` in a stylesheet inside a shadow root registers nothing.
- The runtime registers the same five custom properties with `CSS.registerProperty` when it loads, so layouts inside shadow roots get `.outward`, `.at-value` and the ellipse check without help from the app.

**Fixes**

- redraw only for what the drawing reads; register properties from the runtime [`71f8995`](https://github.com/zumerlab/orbit/commit/71f8995393ef6a558a8c34a296dab107a4f260c0)
- Far fewer redraws. The runtime now redraws only for what the drawing reads: added, removed and reordered elements, `class` changes, inline `--o-*` and font properties, the attributes of `<o-arc>` and `<o-progress>`, and sizes. Any other attribute, or an inline property it does not read (a `transform`, a custom property of the app) written on an ancestor, used to measure and redraw every ring below it on each change.
- Hover and focus no longer redraw the ring under the pointer. Hover styles are CSS (`--o-fill`, `scale`); a `:hover` rule that changes the geometry needs `Orbit.refresh(element)`.
- Arcs and progress write their SVG only when it changes, so a redraw with the same result repaints nothing.

#### [v2.1.0](https://github.com/zumerlab/orbit/compare/v2.0.1...v2.1.0)

> 30 October 2026

**Features**

- satellite on a progress value, outward labels, arc ripple, placed arcs and --o-max [`23d7fe7`](https://github.com/zumerlab/orbit/commit/23d7fe7697f0ab8184b5e7d5da00ab2a72236ae6)
- `.satellite.at-value` sits on the value of the `<o-progress>` in its ring, like the knob of a dial. The progress writes the angle on its ring as `--o-value-angle`.
- `.outward` and `.outward-y` put a label just outside its satellite, along its direction or only above and below. `--o-outward-gap` sets the space.
- `class="ripple"` on `<o-arc>`: waves grow out of the band and fade, to call for attention. `--o-ripple-color`, `--o-ripple-duration` and `--o-ripple-scale` tune them; reduced motion turns them off.
- `start` on `<o-arc>` places it at a point of the ring's scale. A placed arc takes no slot and moves no other arc, so text and segments can go over a ring that already has arcs.
- `--o-max` sets the scale of a ring or system for every arc and progress without a `max` attribute, so values stay in their own units (hours, for example).

**Fixes**

- **deps:** update source-map-js to 1.2.2 [`dcbb5e2`](https://github.com/zumerlab/orbit/commit/dcbb5e20538c2de3cd53e826ba431ab0958841ac)
- **deps:** update source-map-js to 1.2.2 [`3a14e02`](https://github.com/zumerlab/orbit/commit/3a14e02ff4dd5f77cd74c265bbaebdb08372712e)

**Docs**

- refresh sitemap dates after merging dev [`c455887`](https://github.com/zumerlab/orbit/commit/c4558879c0b1fc396fdbe118f15f10082b7821f1)



#### [v2.0.1](https://github.com/zumerlab/orbit/compare/v2.0.0...v2.0.1)

> 27 October 2026

**Fixes**

- Clicking the text of an `interactive` `<o-arc>` works in Safari: the text lets the pointer through to the band.

#### [v2.0.0](https://github.com/zumerlab/orbit/compare/v1.6.0...v2.0.0)

> 27 October 2026

Orbit 2 changes where size comes from: the `.bigbang` is the universe and its box sets the size, so layouts follow their container with no code. To keep a 1.x layout exactly as it was, set `.gravity-spot { --o-force: 500px; }`. See [Coming from 1.x](https://zumerlab.com/orbit/migrating.html).

**Features**

- The universe model: `--o-force` defaults to `100cqmin`, every ring is a share of the box, satellites are universes too.
- New documentation site at [zumerlab.com/orbit](https://zumerlab.com/orbit/), with live editable examples, demos and Orbit Kit.
- `range="auto"` and `text-anchor` for arcs that fit their text; `interactive` and `hit-width` for touch.
- `--o-dir-x` / `--o-dir-y` on satellites; depth layers; `Orbit.ready()` and the `o-rendered` event.
- `value` and `max` are properties on `<o-arc>` and `<o-progress>`, so framework bindings redraw.
- `core-N` as the new name of `from-Nx` (the old name still works).
- `[orbit]` messages in the console explain broken layouts.

**Fixes**

- Reset and themes have zero specificity; utility classes no longer use `!important`.
- Nested systems start from the defaults; `shrink-N` does not leak into them.
- `angle-N` on `.side` points like on satellites; only real `angle-N` classes reset `--o-from`.
- `--o-color` on a ring or satellite gives it its own shades.
- Arcs and progress hide on elliptical rings, as documented.

#### [v1.6.0](https://github.com/zumerlab/orbit/compare/v1.5.0...v1.6.0)

> 25 October 2026

**Features**

- depth layers and full-circle stroke fix [`4de378e`](https://github.com/zumerlab/orbit/commit/4de378e6f135024afe0b50b6249fe4ad2d083420)
- feat: depth layers — `.depth`, `data-depth`, `.layer-front`, `--o-z` per ring and a default depth transition
- fix: a 360° `o-progress variant="stroke"` background is drawn as two half arcs, so it no longer renders shifted

#### [v1.5.0](https://github.com/zumerlab/orbit/compare/v1.4.12...v1.5.0)

> 5 September 2026

- feat: add demo server and layout management for orbit components [`5085bb6`](https://github.com/zumerlab/orbit/commit/5085bb64ca73d1f848d265496382f37a7889695a)
- Correct the SnapDOM import and image export example [`7fc6ff7`](https://github.com/zumerlab/orbit/commit/7fc6ff7d0bc7e2a527906369513c6154801fbcd2)

#### [v1.4.12](https://github.com/zumerlab/orbit/compare/v1.4.11...v1.4.12)

> 4 July 2026

- Mejorar la interacción de los elementos SVG en OrbitArc y OrbitProgress, añadiendo soporte para el atributo "interactive" y optimizando el manejo de texto en arcos. [`60aaf92`](https://github.com/zumerlab/orbit/commit/60aaf92d08e749d0311672c97617de187cb1a5d7)
- Add orbit-kit references to README for ready-made components [`717e098`](https://github.com/zumerlab/orbit/commit/717e098e871bc8524827a1145e6023120ca9b57f)

#### [v1.4.11](https://github.com/zumerlab/orbit/compare/v1.4.10...v1.4.11)

> 31 May 2026

- Fix reflex arc rendering when arcs cross 180° [`f85261f`](https://github.com/zumerlab/orbit/commit/f85261fabcda2f10d6fef6364e5370120b71dce7)
- Add "Using Orbit with AI" section pointing to llms.txt [`b374808`](https://github.com/zumerlab/orbit/commit/b374808a020fe67f7e2347a9b735983ae90ed54f)

#### [v1.4.10](https://github.com/zumerlab/orbit/compare/v1.4.9...v1.4.10)

> 31 May 2026

- Bump esbuild to 0.25.x to fix dev-server vulnerability (GHSA-67mh-4wv8-2f99) [`212d43c`](https://github.com/zumerlab/orbit/commit/212d43cb09c7d43522ad110d56620d1a644f05c6)
- Fix esbuild arm64 binary [`add57f1`](https://github.com/zumerlab/orbit/commit/add57f1a62f814774825615ef5701e5172dfbed3)

#### [v1.4.9](https://github.com/zumerlab/grid/compare/v1.4.8...v1.4.9)

> 31 May 2026

- Refactor SCSS variables to use calc() for base and previous diameter calculations. [`dbca861`](https://github.com/zumerlab/grid/commit/dbca86101f5bd34cb080a033882c1dc0cb73c900). Closes #53


#### [v1.4.8](https://github.com/zumerlab/grid/compare/v1.4.5...v1.4.8)

> 8 March 2026

- Rewrite compile code and commands. Closes #52 [`#52`](https://github.com/zumerlab/grid/issues/52)
- Replace import by use [`3d6b3de`](https://github.com/zumerlab/grid/commit/3d6b3de722a3dfab18ece7879478a31c0e6d6509)
- Fix bug in Safari that prevents show any content [`d924aa0`](https://github.com/zumerlab/grid/commit/d924aa09ff3b2aac3e0fc9e8c55e028e71426ecb)
- Bumped version [`4369687`](https://github.com/zumerlab/grid/commit/43696874ed2f2ba36285fe883ffcc6e98d2c6c1d)

#### [v1.4.5](https://github.com/zumerlab/grid/compare/v1.4.4...v1.4.5)

> 21 January 2026

- fix --o-angle-composite formular for satellite, side and vector [`84a3ca5`](https://github.com/zumerlab/grid/commit/84a3ca569682773f0bb0cd3dc29bb4cf0fc8370b) & [`4d50f1c`](https://github.com/zumerlab/grid/commit/4d50f1cbbf6fa1187c6a4585b5e35146f687e04b)

#### [v1.4.4](https://github.com/zumerlab/grid/compare/v1.4.3...v1.4.4)

> 15 January 2026

- fix invalid :not selector [`4ea7566`](https://github.com/zumerlab/grid/commit/4ea75661e455a375938f2787a6fb7ba196a3c37b)

#### [v1.4.3](https://github.com/zumerlab/grid/compare/v1.4.0...v1.4.3)

> 18 June 2025

- Improve and optimice code [`c71506e`](https://github.com/zumerlab/grid/commit/c71506e304cdfa9bc45b819bd08c79cda57c2092)
- Bumped version [`cbda164`](https://github.com/zumerlab/grid/commit/cbda16426f76b61f4630be12d6e94bfeafc581a1)

#### [v1.4.0](https://github.com/zumerlab/grid/compare/v1.3.0...v1.4.0)

> 19 May 2025

- Fix nested alignamet, closes #39 [`#39`](https://github.com/zumerlab/grid/issues/39)
- Bumped version [`c7fa105`](https://github.com/zumerlab/grid/commit/c7fa105d114eeae97efc2fd55d99d92a9590aa9a)

#### [v1.3.0](https://github.com/zumerlab/grid/compare/v1.2.2...v1.3.0)

> 25 March 2025

- Feat. new ending shapes added [`3482006`](https://github.com/zumerlab/grid/commit/34820062b8eedfd12bf104305816eee5e5d680fe)
- Bumped version [`04f6e74`](https://github.com/zumerlab/grid/commit/04f6e74392094b1930488b4f61088f3381b19078)

#### [v1.2.2](https://github.com/zumerlab/grid/compare/v1.2.1...v1.2.2)

> 8 March 2025

- Add new ending shapes [`144ec4c`](https://github.com/zumerlab/grid/commit/144ec4cc0dc34ebf7f836238e6a9fd589f45458a)
- Fix bug that prevents update text on change [`a6fc1f9`](https://github.com/zumerlab/grid/commit/a6fc1f93b241473e5cf5523a7ca717bdcbf1e04c)
- Bumped version [`a23d4d6`](https://github.com/zumerlab/grid/commit/a23d4d683b888dbdbcb41d723db7bb22b808cf4b)

#### [v1.2.1](https://github.com/zumerlab/grid/compare/v1.2.0...v1.2.1)

> 26 February 2025

- Bumped version [`ee0b828`](https://github.com/zumerlab/grid/commit/ee0b828b55383bfa7c94f6a4d7c22f837a63989a)
- Change transition properties to avoid issue when WC is animated. [`bae9c32`](https://github.com/zumerlab/grid/commit/bae9c3225e5aeff5e56d0b339ab0f82eb461254c)
- Bumped version [`9b93d3d`](https://github.com/zumerlab/grid/commit/9b93d3de546cecf92ee676711243121538102c6b)

#### [v1.2.0](https://github.com/zumerlab/grid/compare/v1.1.0...v1.2.0)

> 6 February 2025

- Update. Closes #31, closes #33, closes #34, closes #35 [`#31`](https://github.com/zumerlab/grid/issues/31) [`#33`](https://github.com/zumerlab/grid/issues/33) [`#34`](https://github.com/zumerlab/grid/issues/34) [`#35`](https://github.com/zumerlab/grid/issues/35)
- Update [`d07904c`](https://github.com/zumerlab/grid/commit/d07904c92c74a5590fba01367de154b4d4d11cad)
- Add intermediate shrink values from 0-100 by 5. [`0f9f4f2`](https://github.com/zumerlab/grid/commit/0f9f4f2b9cded3d19a3f32e437183471e0fa7bc9)
- Update LICENSE [`ed7e366`](https://github.com/zumerlab/grid/commit/ed7e366dc7a26207880c2e794853bd7fe521cab9)
- update [`a90183f`](https://github.com/zumerlab/grid/commit/a90183fe9ce2e5e6c713f4e452d7d77b91d3664d)
- Update LICENSE [`238d9d8`](https://github.com/zumerlab/grid/commit/238d9d8003be862b8fbaee505c427718fb00b94c)

#### [v1.1.0](https://github.com/zumerlab/grid/compare/v1.0.0...v1.1.0)

> 29 January 2025

- Bumped version [`fa0ea45`](https://github.com/zumerlab/grid/commit/fa0ea45a833ff080a7e30b89ae78121fe092ba56)
- fix o-arc styling [`7188159`](https://github.com/zumerlab/grid/commit/71881590fea55f8f29bf6ede3c074507de3eedc5)
- o-progress with new o-arc features [`199d8fc`](https://github.com/zumerlab/grid/commit/199d8fc3bb1d16f292747584a53bc5563c21edf1)
- add ending shapes: circle,bullet,arrow [`2374e1e`](https://github.com/zumerlab/grid/commit/2374e1ee7fa7e36d3164185409d5cffb0deb74f7)
- close enough with bugs [`6bdcd11`](https://github.com/zumerlab/grid/commit/6bdcd113793b0327c2a4477630058da0cbde8b69)
- Fix gap ratio [`f280eef`](https://github.com/zumerlab/grid/commit/f280eeff98d869c941397d180e9c279f26c280fa)
- Fix totalLenght() [`15a5aa0`](https://github.com/zumerlab/grid/commit/15a5aa07b6ca6a8a862c119715ffdeaef8761f2b)
- Fix textPath [`843f34d`](https://github.com/zumerlab/grid/commit/843f34d4b9611ba5d32d17974a2907e38e2b1b16)
- Remove template [`94a9bbc`](https://github.com/zumerlab/grid/commit/94a9bbcada82ee56dd0759690deb3da1d02bb3ed)
- Fix offset [`3e49a83`](https://github.com/zumerlab/grid/commit/3e49a83a9aac7a2f840e839fcc4d1166a76ee5c3)
- first draft [`f8398c4`](https://github.com/zumerlab/grid/commit/f8398c4b56b2089d2139cd6d5e502cf1f9a8542c)
- Improve themes [`0987bb0`](https://github.com/zumerlab/grid/commit/0987bb0554d58f384dd2322de6cb1f611d46a151)
- Remove o-text traces [`7b43b1c`](https://github.com/zumerlab/grid/commit/7b43b1ca0f69af2e1eb83102dd46beab6b002b28)
- o-arx tree-shake code [`eefb5de`](https://github.com/zumerlab/grid/commit/eefb5de0d5e63b207f07b0b1c8f6c46f20244da1)
- Fix theme [`df99dcc`](https://github.com/zumerlab/grid/commit/df99dcc4d33143ee8f2f9d34007fda87c306307a)
- Fix twice registry attemp en some code environments [`706d4e6`](https://github.com/zumerlab/grid/commit/706d4e6f1e5c76994ea7554ddd84a314e44b71f2)
- Update README.md [`e1ab66a`](https://github.com/zumerlab/grid/commit/e1ab66a591bad22d98dc0eb96446ef7dc848f1a8)
- Update README.md [`3f92461`](https://github.com/zumerlab/grid/commit/3f92461f2bfc62cbdc4f202791fb8fca67ef2553)
- fix flip curved text [`8fc8554`](https://github.com/zumerlab/grid/commit/8fc85549da29feb1ce66a89e13f6635332ee8039)
- Update LICENSE [`6c09bed`](https://github.com/zumerlab/grid/commit/6c09bedd23ed98a122c0e52b9e42525e8dee1796)
- fix innerOuter init order [`6c3255e`](https://github.com/zumerlab/grid/commit/6c3255e56c08bed0b9ee11c6fdaeb34bf64d9c07)
- restore [`e274e79`](https://github.com/zumerlab/grid/commit/e274e796e5b62077e622fa2e31ec7f536b5d4d3d)
- Move to .github [`90e1d4c`](https://github.com/zumerlab/grid/commit/90e1d4c0713c7feace9fa6b3d267f746c9da6b0e)

### [v1.0.0](https://github.com/zumerlab/grid/compare/v0.6.0...v1.0.0)

> 28 December 2024

- Fixes flip text position. Closes #21 [`#21`](https://github.com/zumerlab/grid/issues/21)
- fusion o-text into o-arc [`27b346c`](https://github.com/zumerlab/grid/commit/27b346ca8a8de3dea0a1a0c10aaef472b1fd8df4)
- Update [`b64d8b0`](https://github.com/zumerlab/grid/commit/b64d8b01f3359ea3635a7474160b137c19af25f3)
- complete o-text o-arc fussion [`49bbaa8`](https://github.com/zumerlab/grid/commit/49bbaa8b3e85de6cc911d7bd0f354d7563ac4b3c)
- Fix custom css vars [`85177e9`](https://github.com/zumerlab/grid/commit/85177e91dd3eb5a07a3f8b08ab91c685f37bec24)
- fix gap to work with flip arc [`9ced925`](https://github.com/zumerlab/grid/commit/9ced925e511ad8b88215cd3d531569d48d3efc33)
- Fix custom css var names [`8f63c47`](https://github.com/zumerlab/grid/commit/8f63c472df0e8be273a108a3a64867da056455be)
- Add chart capability [`ca5f1c9`](https://github.com/zumerlab/grid/commit/ca5f1c998c7fe376588f0bd94f9ed4b4489cdcbf)
- remove deprecated o-text traces [`f11a74e`](https://github.com/zumerlab/grid/commit/f11a74edb6090eec0f9fa512874a411bc9a56592)
- Bumped version [`b226da5`](https://github.com/zumerlab/grid/commit/b226da50fefb031ec7505f8fe534ae743a5810e8)
- Fix spin-lock and capsule behaviour [`8a871ee`](https://github.com/zumerlab/grid/commit/8a871eeafa630465e72e1d01af6908c7ce8c46d4)
- Add circle shape Safari fallback [`e54a235`](https://github.com/zumerlab/grid/commit/e54a2354fe4211e6b476b41aa6c36aac588da14d)
- fix spin-lock and capsule [`5b92b28`](https://github.com/zumerlab/grid/commit/5b92b28f26a247f3b39fb88621ef58703452d8ed)
- Fix grow utilities [`2c02f51`](https://github.com/zumerlab/grid/commit/2c02f51c4531c7424b0cdfe0dc0daf8bb318f08a)
- fix gap calculation [`e69b4a7`](https://github.com/zumerlab/grid/commit/e69b4a782b35d951868fb9ca79838801b3108af2)
- Add circle shape Safari fallback [`c6cfb3f`](https://github.com/zumerlab/grid/commit/c6cfb3f8b1f6c2195e99d16f2ffe4113f565750d)
- Remove .rounded since is deprecated [`1e6bf67`](https://github.com/zumerlab/grid/commit/1e6bf6763bb5f247c717841f7f8783f6eecbc601)
- add check safari shape support [`9c280ce`](https://github.com/zumerlab/grid/commit/9c280ce608e2e5fcfa0ef755c6a91e45c49384e3)
- rename stable to horizontal [`30cbdd6`](https://github.com/zumerlab/grid/commit/30cbdd68de081a030780e1d68f17fe5e36ba845d)
- Fix color blue [`d97e77f`](https://github.com/zumerlab/grid/commit/d97e77f2187d3598ca372b4f196965fdcaf0af87)
- Rename sync-rotation to spin-lock [`7fe0041`](https://github.com/zumerlab/grid/commit/7fe0041816f451ec9a0e54aae67abe3934ede3dd)
- remove trim() content [`6ea69c9`](https://github.com/zumerlab/grid/commit/6ea69c97baf9d86bd1df5474746b1a9e103dbfe4)
- remove debug log [`e29d267`](https://github.com/zumerlab/grid/commit/e29d2679a0a4daf845febcd2f90d6afa321c7557)
- Fix shrink-x inheretance [`444fe22`](https://github.com/zumerlab/grid/commit/444fe22dee51a0273ba544b33fc31d00b6ae8e63)

#### [v0.6.0](https://github.com/zumerlab/grid/compare/v0.5.0...v0.6.0)

> 7 October 2024

- Improve Orbit.resize() [`13f278b`](https://github.com/zumerlab/grid/commit/13f278bc5dc6a630977d0b881cd6b3e10529d6e0)
- chore [`54cc146`](https://github.com/zumerlab/grid/commit/54cc1469af135cd09a334c49c877a23141fef843)
- Bumped version [`e797199`](https://github.com/zumerlab/grid/commit/e79719968a09a9675927cae1038ca8e707e4d4d7)
- chore [`06ee9de`](https://github.com/zumerlab/grid/commit/06ee9de4ae98a4cdd89c8f7bf6146aaadac5616d)

#### [v0.5.0](https://github.com/zumerlab/grid/compare/v0.4.1...v0.5.0)

> 4 October 2024

- closes #18 [`#18`](https://github.com/zumerlab/grid/issues/18)
- closes #14 [`#14`](https://github.com/zumerlab/grid/issues/14)
- update [`ba3f5ac`](https://github.com/zumerlab/grid/commit/ba3f5ac3a840bd320eee804df909c813167e4df3)
- Changes o-slice by o-arc [`cb8d3e3`](https://github.com/zumerlab/grid/commit/cb8d3e357414220c058e752e68ac2234e0f6341d)
- update [`0c78b95`](https://github.com/zumerlab/grid/commit/0c78b9523a192cc0bda997a4227daf8bafcb9ddb)
- update [`4d1edc1`](https://github.com/zumerlab/grid/commit/4d1edc154cb069f19b1f086c0ed2d4f4adbb78c6)
- update [`8874447`](https://github.com/zumerlab/grid/commit/8874447fef45c102b15f45b226de4b4d209bb0ae)
- Create FUNDING.yml [`9c81080`](https://github.com/zumerlab/grid/commit/9c8108069d0a8f77f07ce4d8c193974c359e8357)
- Update README.md [`213b55f`](https://github.com/zumerlab/grid/commit/213b55f6fff6182aeeb21380f25f7b842ced93e1)
- update [`158a009`](https://github.com/zumerlab/grid/commit/158a009037041af37f94b6c44fc03138274af47f)
- update [`0494644`](https://github.com/zumerlab/grid/commit/04946441cd62b037245b88aaf90bcaff87846e0e)
- Update README.md [`1819c7f`](https://github.com/zumerlab/grid/commit/1819c7f245ce63768d9f354f2a727751e63f464d)
- Bumped version [`4e9f888`](https://github.com/zumerlab/grid/commit/4e9f888eb5aa4d1166992070733de531551f1ceb)
- Update README.md [`1b4264a`](https://github.com/zumerlab/grid/commit/1b4264a8e108e3298c4cbeca420289d6946291bd)
- chore [`5b2205b`](https://github.com/zumerlab/grid/commit/5b2205b3360f464abb1837c7f4b704b9d0330af1)
- update [`be740b9`](https://github.com/zumerlab/grid/commit/be740b911350306119c6252df36a6aac968292e3)
- Update README.md [`ab78ba8`](https://github.com/zumerlab/grid/commit/ab78ba8a349b3d7adf6d2a68c33695880ed2ca25)
- Update README.md [`06f3993`](https://github.com/zumerlab/grid/commit/06f3993a09edfb946ed63af61565f8b91f5538c1)

#### [v0.4.1](https://github.com/zumerlab/grid/compare/v0.4.0...v0.4.1)

> 29 August 2024

- Bumped version [`d058cb6`](https://github.com/zumerlab/grid/commit/d058cb6bc15b65a99d64bd3d081b014fa2a80508)
- fix angle-composite fallback angle [`83cfd40`](https://github.com/zumerlab/grid/commit/83cfd40cb45f968e2e59d6dfff04d5b470a37d2e)

#### [v0.4.0](https://github.com/zumerlab/grid/compare/v0.3.0...v0.4.0)

> 29 August 2024

- Bumped version [`af0594b`](https://github.com/zumerlab/grid/commit/af0594be9ca48c2bead2c8a7f77d082b8c04cf85)
- chore update [`97284bb`](https://github.com/zumerlab/grid/commit/97284bb1eddd64aca5ca4aad2143d3a973ea069f)
- add gap-0 value [`0f89fa5`](https://github.com/zumerlab/grid/commit/0f89fa5df88b1d5be333eab82811e765d7f1d321)
- add fallback angle-composite [`8ef74be`](https://github.com/zumerlab/grid/commit/8ef74be64929732344f88ceffc0ee1882a7457ee)

#### [v0.3.0](https://github.com/zumerlab/grid/compare/v0.2.9...v0.3.0)

> 29 August 2024

- Fix arbitrary angle-* position. Closes #13 [`#13`](https://github.com/zumerlab/grid/issues/13)
- Fix rounded shape to be adaptative. Closes #6 [`#6`](https://github.com/zumerlab/grid/issues/6)
- Set text-anchor middle as default. Closes #12 [`#12`](https://github.com/zumerlab/grid/issues/12)
- Set min gap as default. Closes #11 [`#11`](https://github.com/zumerlab/grid/issues/11)
- Update README.md [`d0cb8d0`](https://github.com/zumerlab/grid/commit/d0cb8d0d968deee1345aece0f112e1a5d590fdcd)
- Create CONTRIBUTING.md [`524ea85`](https://github.com/zumerlab/grid/commit/524ea8576215f8976b8e78ee3b95a802d910c1ec)
- Bumped version [`aad5adf`](https://github.com/zumerlab/grid/commit/aad5adf13e45537f3f190d0b419d74cd713dffed)
- Update README.md [`040e442`](https://github.com/zumerlab/grid/commit/040e4420fac68cd0d39bd66c9230e3cf38a7f62b)
- Update CONTRIBUTING.md [`2192192`](https://github.com/zumerlab/grid/commit/2192192d32c5b482c290daf1cab365093f14f401)
- chore [`8d29797`](https://github.com/zumerlab/grid/commit/8d29797fbf38ced9099b26f23a9dd829753d58de)
- Update README.md [`20f2366`](https://github.com/zumerlab/grid/commit/20f236653a36fd9d6bdddf28f721b2a315e62379)
- Update README.md [`b133843`](https://github.com/zumerlab/grid/commit/b133843d410f8ebbe2dc1c33025122e99055640f)
- Update README.md [`4d0fe60`](https://github.com/zumerlab/grid/commit/4d0fe6089362b93e64d4756513bd3dc84befc4b1)
- Update README.md [`6cdacb7`](https://github.com/zumerlab/grid/commit/6cdacb7be3e66098a5533076e7650e5720dea765)
- Update README.md [`0e413d6`](https://github.com/zumerlab/grid/commit/0e413d61bc2cc51104d44b0f313238ec21ce86d5)

#### [v0.2.9](https://github.com/zumerlab/grid/compare/v0.2.8...v0.2.9)

> 1 August 2024

- Create CODE_OF_CONDUCT.md [`6e28d37`](https://github.com/zumerlab/grid/commit/6e28d37cc4339c15f016f1afe09933cf92241b9c)
- Refactor bigbang size strategy [`ba946af`](https://github.com/zumerlab/grid/commit/ba946afe008d7d7597d7182feb48cd0e35549c22)
- update [`0acf323`](https://github.com/zumerlab/grid/commit/0acf3232a74a9df79e006eb9388a0c4ca3a98ad4)
- Update README.md [`61cedb7`](https://github.com/zumerlab/grid/commit/61cedb7c7f5da9d2eb03335792b1723af70c47ed)
- Bumped version [`126e77d`](https://github.com/zumerlab/grid/commit/126e77dddb697344bc28c2d636ff746f91d6e6a8)
- delete [`2736e19`](https://github.com/zumerlab/grid/commit/2736e19c75100f253f9446f3d09d67744d2f142a)

#### [v0.2.8](https://github.com/zumerlab/grid/compare/v0.2.7...v0.2.8)

> 31 July 2024

- add CSS trigonomics fx check [`003e707`](https://github.com/zumerlab/grid/commit/003e7073a5c67339abb0ad13f5360cc97afd23b2)
- Bumped version [`462d7e8`](https://github.com/zumerlab/grid/commit/462d7e884e195e5cbc7ad9eee8a9cda74333094e)

#### [v0.2.7](https://github.com/zumerlab/grid/compare/v0.2.6...v0.2.7)

> 30 July 2024

- Add bigbang align utlities [`02da36d`](https://github.com/zumerlab/grid/commit/02da36db4fc1213dd5441e5dfeddcc7721598456)
- Bumped version [`7ecdb2d`](https://github.com/zumerlab/grid/commit/7ecdb2d7ca5904cf65917210154f15367e88dea4)

#### [v0.2.6](https://github.com/zumerlab/grid/compare/v0.2.5...v0.2.6)

> 30 July 2024

- update [`1fb7142`](https://github.com/zumerlab/grid/commit/1fb71429138be164676f5f7704629a01eb29a3ba)
- Add --o-force size to .bigbang&gt;.gravity-spot [`1f2bc87`](https://github.com/zumerlab/grid/commit/1f2bc8703194ab5e93170ab16dd2b1deef9b8f3b)
- Update README.md [`6cc0c51`](https://github.com/zumerlab/grid/commit/6cc0c512d2939dd0270e84e7fe3e6002a1e72b53)
- Bumped version [`01b6880`](https://github.com/zumerlab/grid/commit/01b68805251e8b08d4f6659d2831a86a366412b5)
- Update README.md [`99c2e2b`](https://github.com/zumerlab/grid/commit/99c2e2bd4a3753a879876e97784b0b056e45ebeb)
- Update README.md [`9144c37`](https://github.com/zumerlab/grid/commit/9144c37bf9b9368d6617d89239a794c25690df58)
- update [`d8b57f6`](https://github.com/zumerlab/grid/commit/d8b57f6e5b2b0cf0f97c8928429850f42672563f)
- Update README.md [`8a96dc3`](https://github.com/zumerlab/grid/commit/8a96dc34a2aca4d4eaca4245d4fbb4638c2f41b7)
- Update README.md [`2773e51`](https://github.com/zumerlab/grid/commit/2773e516ae231a5390741f41dc877f7413fe8b98)
- update [`e9e370f`](https://github.com/zumerlab/grid/commit/e9e370fd3714cb95f446e3d38d6d2823f876968e)

#### [v0.2.5](https://github.com/zumerlab/grid/compare/v0.2.4...v0.2.5)

> 29 July 2024

- Bumped version [`3508720`](https://github.com/zumerlab/grid/commit/3508720fe2ae3a449bb64289c93082542fc23b73)
- add reset initial orbit on gravity-spot [`6957530`](https://github.com/zumerlab/grid/commit/6957530a5151327ca60c02e8254cee669b87cde3)

#### [v0.2.4](https://github.com/zumerlab/grid/compare/v0.2.3...v0.2.4)

> 29 July 2024

- fix bug when initial orbit &gt; 0 [`7345566`](https://github.com/zumerlab/grid/commit/734556612e834f04301b6683809ebb846c07de76)
- Bumped version [`abef1ae`](https://github.com/zumerlab/grid/commit/abef1ae4e82435e744804c76e42ff562bccd6cc7)

#### [v0.2.3](https://github.com/zumerlab/grid/compare/v0.2.1...v0.2.3)

> 29 July 2024

- change names and fix utility bus [`85b0910`](https://github.com/zumerlab/grid/commit/85b0910f6eb3ebe99da0e6d27ed7c57d6d40f1b4)
- update [`b7b6339`](https://github.com/zumerlab/grid/commit/b7b6339cc08c121c881e7a521f95fd47b9db5c9c)
- Bumped version [`884161a`](https://github.com/zumerlab/grid/commit/884161ae3e4738bfd9b04332b0c76ffa7167f7bd)
- update [`e7a3045`](https://github.com/zumerlab/grid/commit/e7a304546d75c475f14c725a06e54b2b96ebe31a)
- update [`0ff3c20`](https://github.com/zumerlab/grid/commit/0ff3c2046e39a4924590bb37467c930550565df8)
- cleanup code [`8460a57`](https://github.com/zumerlab/grid/commit/8460a57ec798bb952b05819e08fb119634d0a3d2)

#### [v0.2.1](https://github.com/zumerlab/grid/compare/v0.2.0...v0.2.1)

> 21 July 2024

- Bumped version [`db42eba`](https://github.com/zumerlab/grid/commit/db42ebaec6593b88b7790bbbb86878fb48ac7916)
- chore update [`2931ea8`](https://github.com/zumerlab/grid/commit/2931ea852e44f0f19f268703a10b277a8c550f5a)

#### [v0.2.0](https://github.com/zumerlab/grid/compare/v0.1.0...v0.2.0)

> 21 July 2024

- Bumped version [`15ead07`](https://github.com/zumerlab/grid/commit/15ead077a7726b4061bb647ec9287dad6469b7b4)
- set proper name for npm [`1556e8d`](https://github.com/zumerlab/grid/commit/1556e8dcc43c249b04e37296cbb66fe4bd292c0e)

#### [v0.1.0](https://github.com/zumerlab/grid/compare/v0.0.1...v0.1.0)

> 21 July 2024

- Bumped version [`229b376`](https://github.com/zumerlab/grid/commit/229b376b0a2c6204b0e0bdf02bb2261584cb7f21)
- add files to pubish [`d748339`](https://github.com/zumerlab/grid/commit/d7483394328c4f7087ac767118543ee041eaa1bc)

#### v0.0.1

> 21 July 2024

- Auto child [`#3`](https://github.com/zumerlab/grid/pull/3)
- update [`3484d22`](https://github.com/zumerlab/grid/commit/3484d22388579279ba56ccd63d8da6441fd2b0c2)
- update [`635af59`](https://github.com/zumerlab/grid/commit/635af59d4213dc86a2cd12ba5d9fd5a46278d5ba)
- update [`d273706`](https://github.com/zumerlab/grid/commit/d27370634c07b46d97b9201473d8b23652a1e962)
- update [`03836d1`](https://github.com/zumerlab/grid/commit/03836d1addb146ab3ccf185effae3b22b480f4cb)
- update [`53593f0`](https://github.com/zumerlab/grid/commit/53593f07d6d7541cee35218f85af994ff116586c)
- Feat split & organize files [`21fdb9b`](https://github.com/zumerlab/grid/commit/21fdb9bc9fcf24c9be33a02c42084ba9d036c526)
- Add visual css testing tools [`2898472`](https://github.com/zumerlab/grid/commit/2898472ee87a37ce99eb5c0bba5181dd0a7575c5)
- add file change [`67830be`](https://github.com/zumerlab/grid/commit/67830bebdd332179bff5a4dc868e3ff670645d34)
- update [`a95bcf8`](https://github.com/zumerlab/grid/commit/a95bcf8d6305cbcf390439576df03f6a74ba3d39)
- remove o- [`7db4c82`](https://github.com/zumerlab/grid/commit/7db4c826bddf1d854f0f7eab7bb4a4ddde17d93c)
- add scss [`aa6f69c`](https://github.com/zumerlab/grid/commit/aa6f69c8125369236e803549203a044c579ef9aa)
- Adding item alignment [`e74ecef`](https://github.com/zumerlab/grid/commit/e74ecef29c5a674c6cf2f53bf3b65bd7b990e6bc)
- new desgin for orbit [`760af99`](https://github.com/zumerlab/grid/commit/760af995030f4e1bd1bac37899fda17585dda2c8)
- add root orbit aligment [`202f71d`](https://github.com/zumerlab/grid/commit/202f71d6644d239e0658022352ccb34e91523bf8)
- wip core [`196e976`](https://github.com/zumerlab/grid/commit/196e97633369b6d46f6ac2e0d26a5a386f2a86ce)
- add prefix o- [`92b0f40`](https://github.com/zumerlab/grid/commit/92b0f4003fdc417026103a819b46c9fa96d2ab24)
- delete draft files [`26d0aaf`](https://github.com/zumerlab/grid/commit/26d0aaf60a1b0cbeed17d8cee885341bdc34226b)
- update [`15dade5`](https://github.com/zumerlab/grid/commit/15dade544a2e7ee594c181a47acc5707bf65130d)
- fix initial angle [`4ec5992`](https://github.com/zumerlab/grid/commit/4ec5992389d3da21f73d25ded919befc35d86d22)
- update [`5073a69`](https://github.com/zumerlab/grid/commit/5073a69c6e612d76843e88e463d0ab5c7f25b979)
- names changed [`7f5929f`](https://github.com/zumerlab/grid/commit/7f5929fa9b84f0fafe8915863e69386d2b1b23e0)
- update [`c08f976`](https://github.com/zumerlab/grid/commit/c08f9764cd5929ea268ecc7afe99653547b385bc)
- update [`8cbf61c`](https://github.com/zumerlab/grid/commit/8cbf61c825512c0c404f360c63b5ef64c23af77f)
- update WC [`dd3d018`](https://github.com/zumerlab/grid/commit/dd3d018b73e0b0889166732196fedbd183c1d3be)
- fix label pos [`de8ddf3`](https://github.com/zumerlab/grid/commit/de8ddf3641bb91e6571298b701eeb52af212c6ed)
- format file [`9f941b7`](https://github.com/zumerlab/grid/commit/9f941b79968bfab55552ab98d51fd73987cb5014)
- SCSS migration completed [`3578e26`](https://github.com/zumerlab/grid/commit/3578e262ee53db343341f712a3f40216052917bd)
- update [`701daa1`](https://github.com/zumerlab/grid/commit/701daa137870519b3c45dd122575c2dcf25aa7d8)
- Tha ring adventure [`018a6e8`](https://github.com/zumerlab/grid/commit/018a6e83aa2358b269cc9615c8d6d828746cdd11)
- add label positions [`6bfcd86`](https://github.com/zumerlab/grid/commit/6bfcd86b2da880f953d8c713be720c425bbfb70a)
- Fix align item classes [`e45bf2f`](https://github.com/zumerlab/grid/commit/e45bf2f210644a5c3f78d756ef937f04d53a36cc)
- Fix offset angle [`605ae85`](https://github.com/zumerlab/grid/commit/605ae8528006c85ec134cd1f00f999f2acc8cb92)
- organize project folder and files [`7e875d3`](https://github.com/zumerlab/grid/commit/7e875d351132cef6f37b617d795169a49f3398e4)
- add arc and offset vars [`b5c51e5`](https://github.com/zumerlab/grid/commit/b5c51e58ae9019bd7ad9ccce59d770af15a9db4c)
- update [`c477381`](https://github.com/zumerlab/grid/commit/c477381b179b719cdef55f9b33a7f24e6c5322cb)
- update [`4177153`](https://github.com/zumerlab/grid/commit/4177153f006e7b587b92cadb96747242a716888d)
- Fix descendant combinator bug [`a22c5bb`](https://github.com/zumerlab/grid/commit/a22c5bbda7c091ea57f4bd8a6937f6c6a6f005d9)
- fix offset [`74b7183`](https://github.com/zumerlab/grid/commit/74b7183af6a21545a83c2ac11f5232e68b44aa78)
- update [`f627629`](https://github.com/zumerlab/grid/commit/f627629cae00ab9983c60e519b5ec24cc9c784bb)
- update [`1459fe2`](https://github.com/zumerlab/grid/commit/1459fe261090f024e32f6412eb55fcc8a1a52e9a)
- update [`3275200`](https://github.com/zumerlab/grid/commit/3275200102660cbffabdd0bdaa4de05fb764821c)
- update [`af84642`](https://github.com/zumerlab/grid/commit/af84642513b8196f24b1a375090453dbbce42f3c)
- update [`dc9b4ad`](https://github.com/zumerlab/grid/commit/dc9b4ad0d0cee1a59c5698e069119501d1291ef4)
- Fix private scss and folders [`f6b00c6`](https://github.com/zumerlab/grid/commit/f6b00c6b3353796ffad30970e4e7d9b73a5f8434)
- update [`de31157`](https://github.com/zumerlab/grid/commit/de31157a670c973f300a1e72b7b919f0b8a09555)
- update [`4f0081d`](https://github.com/zumerlab/grid/commit/4f0081d0490132368ebd560508cfbc12482b4ab4)
- fix ending shape and gap [`d5fd7ce`](https://github.com/zumerlab/grid/commit/d5fd7ce3ec3906b075cffa7d902cd59c850776e4)
- fixing label text pos [`161b56d`](https://github.com/zumerlab/grid/commit/161b56d3899d56a0f1965650e0376de0a15d7a07)
- add examples [`258bd8a`](https://github.com/zumerlab/grid/commit/258bd8a5089f152d5c635ac62f39619e3f4ac1d9)
- sass optimization [`4c92593`](https://github.com/zumerlab/grid/commit/4c92593aa11bf8587ad330549038ade42cd013fc)
- update [`f065823`](https://github.com/zumerlab/grid/commit/f0658236e7cacddc3e3b76cfd0e7b90625041b91)
- update [`a3a424b`](https://github.com/zumerlab/grid/commit/a3a424b0abcc49257f65d7730db2bba72177db23)
- add ellipse feat [`1b28ab7`](https://github.com/zumerlab/grid/commit/1b28ab7a239ec9a9c98543a1371bd1f931b1fa28)
- update [`bc5dbae`](https://github.com/zumerlab/grid/commit/bc5dbaea0b33478fbb197078c24a6f250d9a3695)
- update [`ed93abf`](https://github.com/zumerlab/grid/commit/ed93abfc603c7f5b4858acecacd7cabb224b4f48)
- update [`619ab22`](https://github.com/zumerlab/grid/commit/619ab2208897caa7f75d451864b696cfd495bfe8)
- add comments [`1476189`](https://github.com/zumerlab/grid/commit/1476189d3f8a8a8f54bc080251d4e490c09ffcad)
- reorder and reorganice [`db443bd`](https://github.com/zumerlab/grid/commit/db443bd9a9db0acfb3ddf44f2cb4ef1b4465f839)
- add context menu [`fdf2ad1`](https://github.com/zumerlab/grid/commit/fdf2ad1a05dd96519af8f4b5417067d5a90be8da)
- update [`566b807`](https://github.com/zumerlab/grid/commit/566b8072c2a96f5d747b44a911ced9e1e488e208)
- change names [`6fced2a`](https://github.com/zumerlab/grid/commit/6fced2af1eaef9f0998ec86a41683dc307ff8767)
- fix nested rings [`99cfb4e`](https://github.com/zumerlab/grid/commit/99cfb4ef59f3001cedeaccc911d2f27c0a5b8708)
- Add files via upload [`491decd`](https://github.com/zumerlab/grid/commit/491decd84ca52c2179f1b953e25a373f393a3f99)
- update example [`1069e6e`](https://github.com/zumerlab/grid/commit/1069e6eff4f118d6f2dc8e6a25f6539ef9f141dc)
- final update before going public [`5ee61c9`](https://github.com/zumerlab/grid/commit/5ee61c95bb895439449eacdbce675eaf3122bd21)
- update [`30d2dc0`](https://github.com/zumerlab/grid/commit/30d2dc0ce3b6c9fbc2e983b143a047fe5fe4bc7f)
- optimice sass [`e5f1576`](https://github.com/zumerlab/grid/commit/e5f1576c01d859638702439211f35dad54a183c5)
- add new example [`9b6ebe0`](https://github.com/zumerlab/grid/commit/9b6ebe08b92a42afd0fa5740e1491dc48971eaf2)
- simplify code. Bug angle docker [`9a42604`](https://github.com/zumerlab/grid/commit/9a4260496ac8bc696cdb7a79a4f39c662b188856)
- update [`3b5df83`](https://github.com/zumerlab/grid/commit/3b5df83f5541d64b87f40d31e63d44df154ca0f0)
- Fix clock demo [`dc3f8ea`](https://github.com/zumerlab/grid/commit/dc3f8ead928e4310b59f9312b1962d2f109fb42c)
- update [`37c6e16`](https://github.com/zumerlab/grid/commit/37c6e163426543191473fcef20169654062fdee5)
- fix ? core item angle [`6fed9b3`](https://github.com/zumerlab/grid/commit/6fed9b3591fdd05d478efd8bc0235d1fe9b50da4)
- update example. Gap still buggy [`d4ab4e2`](https://github.com/zumerlab/grid/commit/d4ab4e27a78119d78cc007f08b202eb9451665fa)
- feat label connector as pseudo class [`d357ad3`](https://github.com/zumerlab/grid/commit/d357ad3dc4179d3577ca508d7488b358afdfc686)
- change theme approach [`eef4bb6`](https://github.com/zumerlab/grid/commit/eef4bb65b95e12ba80a5b9a1a54fda1419099e27)
- add line shape [`24eaf15`](https://github.com/zumerlab/grid/commit/24eaf15f3e3943fbbfcd10c6538a6e1d37de1e94)
- update [`f8cba78`](https://github.com/zumerlab/grid/commit/f8cba78f83c7c23dec026c947809a1734c074346)
- add custom orbit size [`03ffa39`](https://github.com/zumerlab/grid/commit/03ffa3977f500c4fb61a124be4e0acdb562af55a)
- update [`4a0df14`](https://github.com/zumerlab/grid/commit/4a0df140792b0245c24e849bcc7914acb227b4e0)
- Update example [`3138432`](https://github.com/zumerlab/grid/commit/31384323ee07a5a1971811394940b0677942a203)
- update [`9d2d42e`](https://github.com/zumerlab/grid/commit/9d2d42e5d3961c308e5752d42f0f7505bdb8c6c8)
- Use zumer ui with bootstrap [`6de38ad`](https://github.com/zumerlab/grid/commit/6de38addc5ef76c3f98381e4265c205e9daf116c)
- improve theme [`2320df2`](https://github.com/zumerlab/grid/commit/2320df287ef4a4f77c94e0a75eecaef18380d347)
- optimize code and add max value and max-angle [`6a13049`](https://github.com/zumerlab/grid/commit/6a1304956224c5596dfa7a1efadd0b6cbc1987c7)
- arc as shape [`68fbf19`](https://github.com/zumerlab/grid/commit/68fbf19f62a371cafbe076e76b74c9cacb0e7503)
- update [`e40ae8b`](https://github.com/zumerlab/grid/commit/e40ae8bee2069ac1905c2bee0b5776f2d5b7af7f)
- Add svg progress circle [`22ad67d`](https://github.com/zumerlab/grid/commit/22ad67dc1931b77e0bb88d8b8fb4a5c9d94f4058)
- update [`ffe3c57`](https://github.com/zumerlab/grid/commit/ffe3c57bc1f65cd24a2e900635cf6e06714e916b)
- update [`70a95ca`](https://github.com/zumerlab/grid/commit/70a95caff59499bdfda40cadfefec35c31593a4b)
- alpha bubbles stage (ABS) [`6534001`](https://github.com/zumerlab/grid/commit/6534001d101be92902a45fb4c98cbf67be639f1c)
- sass optimization [`a601104`](https://github.com/zumerlab/grid/commit/a60110462fb61eae546806a3ad7ba219b3ba0a75)
- update [`b5446e4`](https://github.com/zumerlab/grid/commit/b5446e4028683e40665b5a52769c9faf822e7908)
- update [`d821748`](https://github.com/zumerlab/grid/commit/d8217482d9f739b21b0af3cfa544c7f6d1de9866)
- update [`4b4934f`](https://github.com/zumerlab/grid/commit/4b4934fe4807611ad5432e8ad95dea5375794d6c)
- Add item content layer [`eecbca9`](https://github.com/zumerlab/grid/commit/eecbca92f0679d6169a5aece58e44e7a00c56017)
- labels fixed [`4a5694a`](https://github.com/zumerlab/grid/commit/4a5694ae00d95b1b01e8f31805df8c1c2c5ae13d)
- fixing bugs cause of name changes [`22dace2`](https://github.com/zumerlab/grid/commit/22dace284243a22d5cdffd090bd98acfe77dcdad)
- WIP merging classes [`2f1aad4`](https://github.com/zumerlab/grid/commit/2f1aad4bb973e23e647f2dee5e412a501c898326)
- Fix clock demo [`858dfc3`](https://github.com/zumerlab/grid/commit/858dfc340090e1f62822c85f83743be76989c2b5)
- add nested orbits aka sub-orbits [`e7c0e3a`](https://github.com/zumerlab/grid/commit/e7c0e3aaea9a4c47657a57bdbeffc5994b439e78)
- update [`fcff4cb`](https://github.com/zumerlab/grid/commit/fcff4cbe622f99c4be37ed6bb23941fab1f51729)
- update [`ea5628f`](https://github.com/zumerlab/grid/commit/ea5628f0717ad63da6844c160dfc4ba6cf0be290)
- update [`87945ab`](https://github.com/zumerlab/grid/commit/87945ab35d58e40fc27388d35a4a1fc862ba8164)
- WIP ARC [`e605dbe`](https://github.com/zumerlab/grid/commit/e605dbef58db858f5080ee69a6913abc768db0b8)
- ABS - Responsive [`c1c27ea`](https://github.com/zumerlab/grid/commit/c1c27ea61e66bb4450b923f363b36ebbfc6f4315)
- arc shape done [`a5e10dc`](https://github.com/zumerlab/grid/commit/a5e10dcb5072dcee51c6358a8dc33df0b190e131)
- wip perfect fit arc segment [`717584c`](https://github.com/zumerlab/grid/commit/717584c0dddea0246251c0d2c7be235039b0f35e)
- WIP svg [`e9acb4e`](https://github.com/zumerlab/grid/commit/e9acb4e8a3cdc463d3255e750d86c6b164c3d35b)
- add wip clock example [`0f725a8`](https://github.com/zumerlab/grid/commit/0f725a8be78b62d4b5b7c67e1bddb8b356aa345d)
- simplify css classes [`8749d74`](https://github.com/zumerlab/grid/commit/8749d7493ea1a66c3261cb1a1f15676431243d90)
- update example [`4d69dff`](https://github.com/zumerlab/grid/commit/4d69dff1f64a424957ae3c6d98eb0b948e0fd685)
- update example [`96210f0`](https://github.com/zumerlab/grid/commit/96210f0e721922e3ead9cdd7e98a5e1f9f66c211)
- update [`ebdc5aa`](https://github.com/zumerlab/grid/commit/ebdc5aab944b2c4d413cb1661b8f36ebe918397f)
- update [`40cba5c`](https://github.com/zumerlab/grid/commit/40cba5c1b171052e87417fdd70071a953ce0a562)
- update example [`da33592`](https://github.com/zumerlab/grid/commit/da33592dd8eb66d208a6a59d052664ea637351bc)
- Arc feat added [`5fa01fc`](https://github.com/zumerlab/grid/commit/5fa01fc91bb1eefb4705e8cc9cfacf1f4a9301f5)
- update example [`ab94af6`](https://github.com/zumerlab/grid/commit/ab94af6af63e92054b38974e2e219fef34bedf98)
- update [`ad6ef04`](https://github.com/zumerlab/grid/commit/ad6ef046f2c9f923fbe4dcfa548005c18e458c59)
- ABS - elipsis [`4824201`](https://github.com/zumerlab/grid/commit/4824201c38db612549540ec8b3af6a034967ffa5)
- Improve example [`1909b4f`](https://github.com/zumerlab/grid/commit/1909b4feba1730e879803ecceb4da7867f7d5f86)
- update [`6cedd77`](https://github.com/zumerlab/grid/commit/6cedd77ee0d77a484294f336729d5116657d664c)
- add media queries [`991ecf0`](https://github.com/zumerlab/grid/commit/991ecf0920e83c9c96293151a8a66d5a96fb67f5)
- update examples WIP [`27106a8`](https://github.com/zumerlab/grid/commit/27106a8924dc86aae9c4e21e316c32cf3cc89fb9)
- add css theme color vars [`e324f81`](https://github.com/zumerlab/grid/commit/e324f81dc7a417939a07c01e658d64761ffeadc4)
- Change html class demo [`ca4d4c4`](https://github.com/zumerlab/grid/commit/ca4d4c4a3e6a32c35abfc6cf172314b947d9107e)
- update [`8ac53bb`](https://github.com/zumerlab/grid/commit/8ac53bbcaf66a278628fe1ac466bc07420830190)
- add google playground [`1e54a1d`](https://github.com/zumerlab/grid/commit/1e54a1ddd096adbcc18673355a9a5658a0b1aec6)
- fix container css properties [`44c4337`](https://github.com/zumerlab/grid/commit/44c4337c95984f93cae5a906f31d869bd8bd579b)
- add name spacing WIP [`0235b04`](https://github.com/zumerlab/grid/commit/0235b04f200e542ea1d3963cd4f2f266b595179a)
- update [`8dc2f3d`](https://github.com/zumerlab/grid/commit/8dc2f3da9ac400b33ec62ba1a033c1572f4c6204)
- trying @container query [`f47068a`](https://github.com/zumerlab/grid/commit/f47068a6b3dd5c148aa4f5897a3a55c7f2e7f269)
- improve arc surface [`93dad9a`](https://github.com/zumerlab/grid/commit/93dad9a589abe4a9c5a8f6b2d05ce32118907158)
- Fix sector border depending on parent size [`90e3f2f`](https://github.com/zumerlab/grid/commit/90e3f2fd1aceb953c33d9645c5eeb72e879fbf87)
- fix angle [`d99d113`](https://github.com/zumerlab/grid/commit/d99d11372d407d2f8247622a5965a930df96ed10)
- update [`64510a8`](https://github.com/zumerlab/grid/commit/64510a85e5b3316a349ddb4530f8a468f35f8da6)
- fix svg progress circle browser compatibility [`430ddc1`](https://github.com/zumerlab/grid/commit/430ddc1ec27710920c843e81bbb8c24760f972c1)
- update [`7f74513`](https://github.com/zumerlab/grid/commit/7f74513c4ba9110cb0fd756e72f54b90cee95fed)
- fix again bug using item with arc-* [`8a7df56`](https://github.com/zumerlab/grid/commit/8a7df56377b7ec17e1f2505c76a98380205dcbe1)
- optimice sass [`c7822fd`](https://github.com/zumerlab/grid/commit/c7822fde35539866d79e42cc0cf1aef942f65c20)
- update [`2eb5507`](https://github.com/zumerlab/grid/commit/2eb5507feea95d0c473ae2687f635f179a7b6e4f)
- ABS - features [`966532b`](https://github.com/zumerlab/grid/commit/966532bd489e577c7744813f11bb024e1d144018)
- include theme file [`499feff`](https://github.com/zumerlab/grid/commit/499feff868275c740a57de5f5f50504ae2b2d22d)
- test labels [`cbeed5d`](https://github.com/zumerlab/grid/commit/cbeed5d4efcf68705a3a29bd409c1964020d4969)
- update label [`f540277`](https://github.com/zumerlab/grid/commit/f54027710956257901b13c36f2b1af900d3a5a61)
- add new controls [`b0eaad0`](https://github.com/zumerlab/grid/commit/b0eaad09a35a29e3231a4187f5024685825177a4)
- update [`11ffb8d`](https://github.com/zumerlab/grid/commit/11ffb8dc3c3a1f477e24e70d9ffcd9567a15435a)
- UPDATE [`ae9d37e`](https://github.com/zumerlab/grid/commit/ae9d37eaff97bd58ecda1fbcd178efc1549f8b90)
- fix sector limits [`b602c68`](https://github.com/zumerlab/grid/commit/b602c6824de1c913a1183681f71057a34099b978)
- feat mvp arc segment [`e5a5a66`](https://github.com/zumerlab/grid/commit/e5a5a660288f04d5999ea18bfd55cb720a2642a2)
- update [`2d9493b`](https://github.com/zumerlab/grid/commit/2d9493b71d422c1164627f5cb2362780deab6bdd)
- WIP svg features [`072a4b6`](https://github.com/zumerlab/grid/commit/072a4b6a31fb61b33d859d1c5931fcb2a17d0bf5)
- Optimize sass live compiler [`4a8cb68`](https://github.com/zumerlab/grid/commit/4a8cb6802600ec14822547fd4733f0495d11f895)
- content postition [`cc050e3`](https://github.com/zumerlab/grid/commit/cc050e3117f6b7609beff5707c6e324b612d0e6b)
- fix bug arc shape and arc angle [`dbd25cf`](https://github.com/zumerlab/grid/commit/dbd25cf81d458dc371c95f6ea36319a7a422fa05)
- update [`60bae1f`](https://github.com/zumerlab/grid/commit/60bae1f319e9f0c99778c2fea5899a7b5aa40c4d)
- Add defaults for item [`fd21c9f`](https://github.com/zumerlab/grid/commit/fd21c9fda3e7c187b85ad4a0279ef37b3609c465)
- update [`c5441f7`](https://github.com/zumerlab/grid/commit/c5441f782bbbc055e36fbecffa9aba3fb97c2d04)
- update [`bc8fee8`](https://github.com/zumerlab/grid/commit/bc8fee8a5f59e56da4621aa0403649129c1490e7)
- wip perfect angle fit [`124d201`](https://github.com/zumerlab/grid/commit/124d2019ec3e1eabfd04c631465d4532e4a939fa)
- update [`e097248`](https://github.com/zumerlab/grid/commit/e0972488b64919cf6dae28fe27a22658140ad5fc)
- revert ellipse on svg [`ad9a561`](https://github.com/zumerlab/grid/commit/ad9a5618225fd1941ec64196700d6b5015e95250)
- Add check firefox has() support [`8d79f49`](https://github.com/zumerlab/grid/commit/8d79f49c1739632e7fc50d07e34d207080f8eb9e)
- tidy up [`cc73b95`](https://github.com/zumerlab/grid/commit/cc73b950b4941f6dd433b7aebaff2ecda3f1a3f6)
- update examples [`4632733`](https://github.com/zumerlab/grid/commit/46327330eb569816e9ece03d82837d10da33f37a)
- updae example [`79a59a7`](https://github.com/zumerlab/grid/commit/79a59a7e878378a632127e482747d87a9214155d)
- wip container query [`d091e2c`](https://github.com/zumerlab/grid/commit/d091e2cdbf78e9bcb29ff3ce3ffb3a2cc81c0ced)
- update [`c3bdb1b`](https://github.com/zumerlab/grid/commit/c3bdb1be23759b549a752c002358b391d7db729b)
- fix label [`37da6c6`](https://github.com/zumerlab/grid/commit/37da6c662a1bc7804d60b5764d681e1066f20594)
- update [`7ba55e6`](https://github.com/zumerlab/grid/commit/7ba55e621f440286a434c09c3d49edaee77220fd)
- add palette [`6ef483e`](https://github.com/zumerlab/grid/commit/6ef483ef743c3fb6a157a5dc6cc1b7b80de0a89e)
- update arc surface [`0512145`](https://github.com/zumerlab/grid/commit/0512145e10cdea66773f85c9225d111833a1fe14)
- ABS - elipsis 2 [`4f18f79`](https://github.com/zumerlab/grid/commit/4f18f793edb6b917013a0da7490abcabcb0517be)
- wip border issue [`9f710ba`](https://github.com/zumerlab/grid/commit/9f710baaa0dda60295899fa1cd0381400f87b6f1)
- add custom ui file [`c47de82`](https://github.com/zumerlab/grid/commit/c47de82ae9b74c93e23481f79fa327b48543d415)
- update [`69ed57c`](https://github.com/zumerlab/grid/commit/69ed57c01f3f93eda838d070f1ddd1e086b57466)
- update example [`b6f2b00`](https://github.com/zumerlab/grid/commit/b6f2b00f24b7b0b389781880ba164941e9858324)
- test element alignment [`58c2251`](https://github.com/zumerlab/grid/commit/58c2251823f894e9a50eb071419ab6e3b0979a73)
- add utility [`dc105e8`](https://github.com/zumerlab/grid/commit/dc105e878c576a02ffb0290654bff3cdc8c3fd41)
- update [`f6ec386`](https://github.com/zumerlab/grid/commit/f6ec386e5656fb1b0ed238de3d459cac8ee4d90d)
- fix layout [`5e7acd5`](https://github.com/zumerlab/grid/commit/5e7acd5900e717e594b7b619472dd15925baa5d0)
- testing content capsule [`49ea8cc`](https://github.com/zumerlab/grid/commit/49ea8cc12810538d957c4caaef9a70da443779b9)
- index zumerized [`e8c6702`](https://github.com/zumerlab/grid/commit/e8c6702d13cb79d2929e00c34958105c8f1cf157)
- update example [`f337b0d`](https://github.com/zumerlab/grid/commit/f337b0d81ec5aab66466745c8f82b1fb272f77f8)
- Reverse rings z-index order [`0d3cf87`](https://github.com/zumerlab/grid/commit/0d3cf873e71c7663beae0a55fff246c12a7e0b7a)
- add clock times [`19bd9d1`](https://github.com/zumerlab/grid/commit/19bd9d109699c763054b4390fa556ed89bfc9af4)
- tries conic gradient progress [`4fb1a8e`](https://github.com/zumerlab/grid/commit/4fb1a8e52f0f325bde29cf8a26a2d2f3b00e7613)
- fix css container query [`7e7bb97`](https://github.com/zumerlab/grid/commit/7e7bb97315733e0c1670a4f98b2dd0e5f5799d1a)
- update [`328e124`](https://github.com/zumerlab/grid/commit/328e1248babe73c21303a3f1439a44a3118f2b28)
- optimice sass [`6a3b5f0`](https://github.com/zumerlab/grid/commit/6a3b5f09c703065f4f4ce0a669ad1145a6e68468)
- add tme to deg function for demo test [`175aa42`](https://github.com/zumerlab/grid/commit/175aa42db66dbfb112c8a7d41cecd57276359b83)
- update [`002e8e8`](https://github.com/zumerlab/grid/commit/002e8e8d344f8efcde1bb5109fee4a4a523881ee)
- svg elements wip [`a9f43cd`](https://github.com/zumerlab/grid/commit/a9f43cd4cf9a2519c58d3400328c476ffc3a72e8)
- improve arc [`d11a401`](https://github.com/zumerlab/grid/commit/d11a401f4249901bbdf9de589fac8661d35c25ae)
- fix nested orbit arbitrary sizes [`dcd1944`](https://github.com/zumerlab/grid/commit/dcd19446e978e419603bbb1dd091b8c5363fffe1)
- fix label positioning [`46aa53a`](https://github.com/zumerlab/grid/commit/46aa53aa0765a2156cfa18600ae8750f7092b8f5)
- update [`7fa1544`](https://github.com/zumerlab/grid/commit/7fa15440130385d4daec5474f4bbb03ca2ce370f)
- update [`53f313c`](https://github.com/zumerlab/grid/commit/53f313c31df69c508d43ca6f7c3b4c5ca2468795)
- delete redundant code [`c1bcadf`](https://github.com/zumerlab/grid/commit/c1bcadf670d3f13cdf00892d31e7d29870de112b)
- update grid [`0aa7d4d`](https://github.com/zumerlab/grid/commit/0aa7d4d4e225ea93ff0ed77cbc0ca10cfb6a52bb)
- add notes [`d88fd02`](https://github.com/zumerlab/grid/commit/d88fd02e2898dfdc949acc022e9ce396099ff3fa)
- update path [`dfe109d`](https://github.com/zumerlab/grid/commit/dfe109dce27f8761c76cf0bf4ff7bb4d7b2aff71)
- update example [`f75d3ea`](https://github.com/zumerlab/grid/commit/f75d3ea88265bb8fb27be3c08a9f9abba5aefb89)
- update example [`295ba90`](https://github.com/zumerlab/grid/commit/295ba902b0e4c675d7e61629c27de2af40f1f00a)
- update example [`3fc6fc9`](https://github.com/zumerlab/grid/commit/3fc6fc936da6368be719d50f33815bef12dfa58d)
- Fix wip core centering [`addc124`](https://github.com/zumerlab/grid/commit/addc124bc6f251d2556681f00856824f0a7f8e93)
- update [`af585d3`](https://github.com/zumerlab/grid/commit/af585d348627a5511feb87e3e495b0fedca026c3)
- update [`4088b17`](https://github.com/zumerlab/grid/commit/4088b179eb06f38df5d54a7f42165e3bdffaf0b2)
- update [`f0aaaee`](https://github.com/zumerlab/grid/commit/f0aaaeeaae7e06fb268b06aaf90e92ab7818a57c)
- update [`f7c42da`](https://github.com/zumerlab/grid/commit/f7c42da686b74959e602c35e4c846406ebb5f962)
- try new element .orb for dialog [`d08711f`](https://github.com/zumerlab/grid/commit/d08711f813b264527d90b735688ae2cb3d51c2bf)
- update [`f410ea9`](https://github.com/zumerlab/grid/commit/f410ea9dfa3ebd52b1b0e0a4d4e9b3b061e24579)
- Fix arc angle [`bf3a67e`](https://github.com/zumerlab/grid/commit/bf3a67ef537c5c054726a5855c2940ccf3daeef0)
- updated [`7d23f70`](https://github.com/zumerlab/grid/commit/7d23f701302759a822b6e457cefa27ec2623fe6f)
- update [`1c875bf`](https://github.com/zumerlab/grid/commit/1c875bfab38daba64370d46fc90ea055b9a2aff8)
- update [`b8ad83a`](https://github.com/zumerlab/grid/commit/b8ad83a8e61eb51f7a728643faf0b1dcebc964f3)
- update [`a80baaa`](https://github.com/zumerlab/grid/commit/a80baaa6d310fac44a2d56e629b0a2256e20cb17)
- update [`26bf248`](https://github.com/zumerlab/grid/commit/26bf248d8d0fe028b77155357db123d979059e3e)
- update [`f07483e`](https://github.com/zumerlab/grid/commit/f07483eeac5204981085ffd0c3c4a347427e7be7)
- Arc segments working! [`99cb0e7`](https://github.com/zumerlab/grid/commit/99cb0e75eb3474d98ad252a792f72bf400ea82a2)
- creating new feat [`0558485`](https://github.com/zumerlab/grid/commit/0558485b1bfb16d3292294ce599e3a9b2f055047)
- fix md sintaxis [`58074f4`](https://github.com/zumerlab/grid/commit/58074f4bd577c81523caa15f68c4bb0ee8996617)
- update [`af1dfcb`](https://github.com/zumerlab/grid/commit/af1dfcb20210a33ce63e14f9d30513338477d758)
- try svg bg [`d03d967`](https://github.com/zumerlab/grid/commit/d03d967cda9abd3d19eb97e776c0e143f459cd67)
- clip path bg [`bebe23c`](https://github.com/zumerlab/grid/commit/bebe23cd385be805ce6e5d1823418b2f11493144)
- Apply new radius on transforms [`ba558e4`](https://github.com/zumerlab/grid/commit/ba558e4b06eaaedc25d5dee473124b43bfd3a465)
- Improve interactive form [`aa5b143`](https://github.com/zumerlab/grid/commit/aa5b143240efd18ffd193b0bb3fda38f7a8ed541)
- update [`a8496f7`](https://github.com/zumerlab/grid/commit/a8496f716b65d4541ec3082c2486c7918a0ae574)
- update [`f4af85f`](https://github.com/zumerlab/grid/commit/f4af85f09bf02b83839b9091e22126d20a4ed510)
- update [`f2c0e05`](https://github.com/zumerlab/grid/commit/f2c0e056e621bd4925093c63306a0bb752b9481f)
- fix multiple ring gap bug [`a29a9e3`](https://github.com/zumerlab/grid/commit/a29a9e3abacc221e0b883e900cfbd66504bc7563)
- update [`b4bdfd4`](https://github.com/zumerlab/grid/commit/b4bdfd4591c219bd713cca63ab703ca646c4bad2)
- update [`80b1b72`](https://github.com/zumerlab/grid/commit/80b1b720b8149e8b6b4fe103868be6f9620d8dc4)
- update [`31f90c9`](https://github.com/zumerlab/grid/commit/31f90c9c86f6e691634d575374770d60c6d6e966)
- update [`108c719`](https://github.com/zumerlab/grid/commit/108c719666c1cd324b57916157d257574a1a03f2)
- update [`8a50f26`](https://github.com/zumerlab/grid/commit/8a50f26ea8e1b6612d36f3255b0b3b3e3bbb0b48)
- update [`c5f6502`](https://github.com/zumerlab/grid/commit/c5f6502f31c24edf10dda3cfa3800c2938a0a37a)
- update example [`f4e8768`](https://github.com/zumerlab/grid/commit/f4e876825deebdb8625b0f0a51ca4e4f588e0d64)
- update readme [`bb1f57f`](https://github.com/zumerlab/grid/commit/bb1f57f12513fb1a6f2e21abf210d02bb5a5ccf1)
- fix bug nested rings and items [`3506b74`](https://github.com/zumerlab/grid/commit/3506b7432c01403bf67be7ff8d93280dede5b9d7)
- Add fine grine ring size [`4916ed8`](https://github.com/zumerlab/grid/commit/4916ed817f775a8f82560ee9b8e5505a18f933ee)
- update [`29c2d14`](https://github.com/zumerlab/grid/commit/29c2d147e98c8272ffeb8007a91c6a98aed75f69)
- update [`9327c0e`](https://github.com/zumerlab/grid/commit/9327c0e15388de6a99ca675a0aab344a02dcc3ec)
- trying to normalize arc params [`2186a48`](https://github.com/zumerlab/grid/commit/2186a48ba106449610dabd8269a63a2c2f2b3568)
- Delete svg [`e0ce503`](https://github.com/zumerlab/grid/commit/e0ce503e160ed2ecba0970a67532923054e94666)
- add svg arc shape [`2570c48`](https://github.com/zumerlab/grid/commit/2570c482911926fa7c829dbce83b48fe24e03af8)
- update [`c3b36c8`](https://github.com/zumerlab/grid/commit/c3b36c89ac65c273a47f4dd0e095100ead4eda37)
- update [`6cf3ed4`](https://github.com/zumerlab/grid/commit/6cf3ed47068f5407140a9c90633dd52b776014fd)
- update [`6716011`](https://github.com/zumerlab/grid/commit/67160119ba56cf79e115a90bf83ac4e22b73e4be)
- chore [`4338503`](https://github.com/zumerlab/grid/commit/43385032c46fdf69ec10fe83ee55bf44ac344488)
- update [`017483f`](https://github.com/zumerlab/grid/commit/017483fc0713ef9b134903d18d7bc3b29028cf7d)
- update readme [`b221e4b`](https://github.com/zumerlab/grid/commit/b221e4bf4ba2d4df6f5ec059aa969d5cda7c1a60)
- update example [`4620b22`](https://github.com/zumerlab/grid/commit/4620b226f83191247f46b4120cbb487cbae42c3a)
- update [`c9c80bf`](https://github.com/zumerlab/grid/commit/c9c80bf622aea49bf61b35cd8fa777b6bbfaaa10)
- update [`f3a6a06`](https://github.com/zumerlab/grid/commit/f3a6a06a010839cebd8a62cd2bf36690712b08fa)
- arc multiple aligment gap fixed [`ff583e5`](https://github.com/zumerlab/grid/commit/ff583e5743871a2aa91a92eb03553a44c67cd245)
- add dev compilation [`28ccc54`](https://github.com/zumerlab/grid/commit/28ccc5490f60f959ea4ac1c892a3066502b9e9d9)
- update example [`b89e464`](https://github.com/zumerlab/grid/commit/b89e4640bf0bb63a599cf842e6fe2091dc94d00f)
- update file [`1f7c14a`](https://github.com/zumerlab/grid/commit/1f7c14ab8358b44a337f3b6dc4f12d200dc24d2c)
- fix limit [`3476839`](https://github.com/zumerlab/grid/commit/347683916f2a065d098bde67f95a3cd8ab45fc7f)
- add layer for content [`c2ccf84`](https://github.com/zumerlab/grid/commit/c2ccf842a9d9f6b154a8dadf6e3e2986ec234bb4)
- change firefox support msg [`e8ac01d`](https://github.com/zumerlab/grid/commit/e8ac01d5d8a64cd8211ecf35f1d3ab1a7f6a88a8)
- change name [`68fe2db`](https://github.com/zumerlab/grid/commit/68fe2db834246ba1c6b3aeef0bb22ca70eb648d5)
- core one orbiter child [`ffaf214`](https://github.com/zumerlab/grid/commit/ffaf2146ba73d7279731e64bb210caa5e96f952b)
- chore [`d100d48`](https://github.com/zumerlab/grid/commit/d100d480d4a48b2f1ce21fe731bb4e3a38809932)
- remove div on ring [`85c141b`](https://github.com/zumerlab/grid/commit/85c141b5696286a87d449f0cffc7205637a4fa71)
- add svg rings [`59bbf4c`](https://github.com/zumerlab/grid/commit/59bbf4c9390971a520f3766e477aeedc2bc20015)
- add popover wip [`3912f59`](https://github.com/zumerlab/grid/commit/3912f59fe1af2f5428ab7e59f75453563897e63e)
- add modal wip [`b6ff6e3`](https://github.com/zumerlab/grid/commit/b6ff6e3437fdd2f499929bfabce9fdfe491c3003)
- fix progress width [`5e513a3`](https://github.com/zumerlab/grid/commit/5e513a373610101b2273b5902800be10c65d6270)
- fix avoid name conflicts [`f225baa`](https://github.com/zumerlab/grid/commit/f225baadc12857f337101a430910fc7ae9819930)
- Arc shapes almost finished [`15101b9`](https://github.com/zumerlab/grid/commit/15101b9b78b08e8fa243b9a6d357449efed4c15a)
- wip arc segments [`96ee47f`](https://github.com/zumerlab/grid/commit/96ee47f36d8bff70517ebc0fb650bd68e4674ec1)
- Update example [`8a9b3bc`](https://github.com/zumerlab/grid/commit/8a9b3bce355fbf136fd55faa77bb228279842192)
- update example [`8c448e5`](https://github.com/zumerlab/grid/commit/8c448e57a67494d67d25a766184914eee3e8bdea)
- add transparent ring [`572e2e8`](https://github.com/zumerlab/grid/commit/572e2e85157db89b6e1c90f2b861e7ddf5e15225)
- Add new shape [`17f6247`](https://github.com/zumerlab/grid/commit/17f6247d206faed44f510bd4ff4c48262e0cc04b)
- Fix arc angle calc [`d908d3e`](https://github.com/zumerlab/grid/commit/d908d3e0ac6198efb8e8fc60d5725a6b6bbb8101)
- update todo [`b0f4543`](https://github.com/zumerlab/grid/commit/b0f4543f147d589af5a48ced440d95be622a5980)
- Delete unused properties [`5c8e357`](https://github.com/zumerlab/grid/commit/5c8e3571e086b2a7551a9a5b37f8e9e7fbed29ce)
- fix esbuild bug [`3007a99`](https://github.com/zumerlab/grid/commit/3007a99d51c037abbe959137a7bbfb21682d390e)
- update [`825b9fd`](https://github.com/zumerlab/grid/commit/825b9fd42dc22a09ffb6c3cd7531bed28c0689cb)
- Fix position on Safari [`20d94d5`](https://github.com/zumerlab/grid/commit/20d94d595e4f8949cd99f106c53d59d9ca1682d4)
- wip sector borders [`f60181b`](https://github.com/zumerlab/grid/commit/f60181b1363e669ce8aa238faf7bbbd0c3b341eb)
- update [`c58c6a6`](https://github.com/zumerlab/grid/commit/c58c6a60c9ee07a024f68ab8ee244192891510fc)
- chore [`73b78ab`](https://github.com/zumerlab/grid/commit/73b78ab3a37a7d536157f5584c54ff521335e5be)
- delete :after [`0652376`](https://github.com/zumerlab/grid/commit/06523761556d4fd45b3097c17bc28648599c2bdf)
- fix border hover arc [`ed0890c`](https://github.com/zumerlab/grid/commit/ed0890c55460fed3ce1193a63e18b2c93562744c)
- update progress [`92a863c`](https://github.com/zumerlab/grid/commit/92a863c020b6368d160497163fb8e4e0bb263dc5)
- wip coords menu [`ffa0d65`](https://github.com/zumerlab/grid/commit/ffa0d655696004c02c6ff6fb46d46e928a9ab42c)
- Update todo [`26ef636`](https://github.com/zumerlab/grid/commit/26ef6361d9e0cedf74fcc2fe8c765efe3d5d6ec4)
- update [`27cb8ef`](https://github.com/zumerlab/grid/commit/27cb8efd92592d3d2a16d9d8fa11bb6ab60b379d)
- fix default orbiter size [`7ef4723`](https://github.com/zumerlab/grid/commit/7ef47232c2edd42267a57895988d86f624167708)
- update [`fb8e148`](https://github.com/zumerlab/grid/commit/fb8e148d217c31a77cf0682045a884f5694d378a)
- try different radius iteration size [`fa686fd`](https://github.com/zumerlab/grid/commit/fa686fdecf40075175b8de02fdb1faa7b07c52cb)
- update [`7c87fdf`](https://github.com/zumerlab/grid/commit/7c87fdfe77a82525397f2cc53da0adcf4222fd24)
- Update README.md [`97f3cf8`](https://github.com/zumerlab/grid/commit/97f3cf899d71750c398f013efa558aa6226c0fac)
- Update README.md [`646e6f2`](https://github.com/zumerlab/grid/commit/646e6f28e400daeb5843e21b487908cdac77fa9e)
- change settings [`ed0060a`](https://github.com/zumerlab/grid/commit/ed0060af097470e4b5e60650e7fce88492dd6b87)
- update [`9217924`](https://github.com/zumerlab/grid/commit/921792475b69dba9c8aa17898d3e98155f7bda34)
- update [`c3ce208`](https://github.com/zumerlab/grid/commit/c3ce208c4714ee30b30b1e77a0ebf6b04174c9af)
- update [`3279771`](https://github.com/zumerlab/grid/commit/3279771cd3f526ad091ad2ed2e1bc9f7e95cfa26)
- Set defaults val on ring [`5b04ad0`](https://github.com/zumerlab/grid/commit/5b04ad02715ef304309c8f665b2be4a44262f14e)
- Update example [`60563c6`](https://github.com/zumerlab/grid/commit/60563c644f927e9b497b67a0cc39cab5c52d81c7)
- Fix core centering [`7a64a79`](https://github.com/zumerlab/grid/commit/7a64a790c4a5c48c8ca96a783a399e7eff1fc82d)
- fix Safari bug on arc border radius [`f17eb67`](https://github.com/zumerlab/grid/commit/f17eb67464604882ab1b8a33cd60ed80af526f68)
- adjust progress class [`7346649`](https://github.com/zumerlab/grid/commit/7346649e552c8a8f2d2be5ede3ee94a15b103c0c)
- change ring border [`990d965`](https://github.com/zumerlab/grid/commit/990d965287527f796a7e64e03aa866bb585defdf)
- update example [`29a57fa`](https://github.com/zumerlab/grid/commit/29a57fa5b9315b78aeed48b92347041d6b0d1ccd)
- remove unused props [`6f60eb3`](https://github.com/zumerlab/grid/commit/6f60eb3d8c99f59458fdafc89e781af375f27abf)
- fix line width [`1cd474b`](https://github.com/zumerlab/grid/commit/1cd474b3ce01c2502b037ae63ddcbdfc84c793af)
- chore gitignore [`d1e9c2c`](https://github.com/zumerlab/grid/commit/d1e9c2c795b94046434ba6390bbd97850e4c3d0f)
- update [`b82a0ab`](https://github.com/zumerlab/grid/commit/b82a0ab3690b0619bc681d975597caebabaccb27)
- add [`8e2afaa`](https://github.com/zumerlab/grid/commit/8e2afaa2299a71702bd3c75541313b5f27f926c4)
- Fix double border on orbit &gt; orbit [`e9850ec`](https://github.com/zumerlab/grid/commit/e9850eca6d3be1c7cd487fb5ac645cb45623cc3d)
- update [`68ef8ae`](https://github.com/zumerlab/grid/commit/68ef8aec151d0f839a5f4606dde12a917e482120)
- update [`417b718`](https://github.com/zumerlab/grid/commit/417b718d34456a4cab2b4a4e1d5dd625e941d887)
- Fix ring box-sizing [`63f3816`](https://github.com/zumerlab/grid/commit/63f38161a923556d8220911ea59697b55bfd2470)
- Add form example [`58cc1c1`](https://github.com/zumerlab/grid/commit/58cc1c177af3d2fc7c2b712c87d18a6ecf841539)
- Initial commit [`d3165e1`](https://github.com/zumerlab/grid/commit/d3165e19830320e8b231871e9896dbb2f432e3cc)
- update [`9873c8a`](https://github.com/zumerlab/grid/commit/9873c8a6bd0ff0932f248a0fed24d204963884e5)
- update logo [`fe4e7fb`](https://github.com/zumerlab/grid/commit/fe4e7fb9333cd4707a8e948fc937b6682e7b18e0)
- add logo [`bae86b3`](https://github.com/zumerlab/grid/commit/bae86b366b3d2d3e360f1f764860334ba5d78ced)
