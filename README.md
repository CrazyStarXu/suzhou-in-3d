# 水城苏州 · Suzhou in 3D

[在线旋转沙盘 · Explore in 3D](https://crazystarxu.github.io/suzhou-in-3d/)　｜　[下载 GLB](https://github.com/CrazyStarXu/suzhou-in-3d/releases/latest/download/suzhou.glb)　｜　[下载 Blender 工程](https://github.com/CrazyStarXu/suzhou-in-3d/releases/latest/download/suzhou.blend)　｜　[离线网页版](https://github.com/CrazyStarXu/suzhou-in-3d/releases/latest/download/suzhou.html)

[![苏州微缩沙盘全景，虎丘塔、古城水巷和金鸡湖天际线](images/suzhou.jpg)](https://crazystarxu.github.io/suzhou-in-3d/)

## 四个独立 3D 景点

点击沙盘上的地标名称、对应建筑或底部景点按钮即可进入。每个景点都有单独的几何模型和近景视角。选择「返回全城」或按 Esc 可回到进入前的观察角度。复制浏览器地址即可分享当前景点。

| 进入场景 | 近景视角 | 模型下载 |
| --- | --- | --- |
| [苏式园林](https://crazystarxu.github.io/suzhou-in-3d/#garden) | 水榭、月洞门、曲桥 | [garden.glb](https://github.com/CrazyStarXu/suzhou-in-3d/releases/download/v1.1.0/garden.glb) |
| [虎丘塔](https://crazystarxu.github.io/suzhou-in-3d/#tiger) | 塔门、砖檐、塔顶 | [tiger.glb](https://github.com/CrazyStarXu/suzhou-in-3d/releases/download/v1.1.0/tiger.glb) |
| [金鸡湖](https://crazystarxu.github.io/suzhou-in-3d/#lake) | 东方之门、苏州之眼、桃花岛、湖面 | [lake.glb](https://github.com/CrazyStarXu/suzhou-in-3d/releases/download/v1.1.0/lake.glb) |
| [古城水巷](https://crazystarxu.github.io/suzhou-in-3d/#canals) | 桥下、画舫、临河人家 | [canals.glb](https://github.com/CrazyStarXu/suzhou-in-3d/releases/download/v1.1.0/canals.glb) |

园林与水巷是苏州典型景观的艺术组合。点击「导出 GLB」即可保存正在浏览的场景。下载的全城 GLB 和 Blender 工程保留原来的全景模型，四个精细模型由[景点代码](src/places.js)单独生成。

Explore Suzhou's canals, classical gardens and lakeside skyline. Select a landmark to enter its detailed 3D scene. Drag to orbit, scroll or pinch to zoom, right-drag to pan, and press Esc to return to the city.

| 苏式园林 · Garden | 虎丘塔 · Tiger Hill |
| --- | --- |
| [![苏式园林](images/garden-view.png)](https://crazystarxu.github.io/suzhou-in-3d/#garden) | [![虎丘塔](images/tiger-view.png)](https://crazystarxu.github.io/suzhou-in-3d/#tiger) |
| **金鸡湖 · Jinji Lake** | **古城水巷 · Canals** |
| [![金鸡湖](images/lake-view.png)](https://crazystarxu.github.io/suzhou-in-3d/#lake) | [![古城水巷](images/canals-view.png)](https://crazystarxu.github.io/suzhou-in-3d/#canals) |

## 浏览与编辑

- **网页**　鼠标左键拖动旋转，滚轮缩放，右键平移。手机可单指旋转、双指缩放或平移。点击「全景」复位，「保存画面」下载不含界面的截图。离线版可在支持 WebGL 2 的现代浏览器中直接打开。
- **模型**　GLB 有 20 个分组、197,487 个三角面。导入时保留 `COLOR_0` 顶点色。Blender 工程含相机、灯光和背景，在 Blender 4.3 中可按 F12 渲染。
- **范围**　沙盘选取虎丘、姑苏古城和金鸡湖沿岸。河道、街区距离和建筑比例经过艺术化调整，不能用于地理测绘。

## 从源码生成

仓库根目录的 `index.html` 已包含模型和查看器，正常浏览无需安装依赖。下列命令在 Python 3.11 和 Node.js 22 环境中运行，会重新生成模型并覆盖网页。

```sh
cd src
python -m pip install --target .packages numpy==2.4.6 shapely==2.2.0 mapbox-earcut==2.1.0
python city.py
npm ci
node build.cjs
```

可选的 Blender 渲染使用单独的依赖目录。

```sh
python -m pip install --target .blender bpy==4.3.0 numpy==1.26.4
python render.py
```

[建模代码](src/city.py) · [查看器](src/viewer.js) · [GLB 校验报告](src/validation.json) · [Three.js 许可证](src/three-LICENSE.txt)

## 地标参考

[苏州市园林局《云岩寺塔》](https://ylj.suzhou.gov.cn/szsylj/ylwh/201604/f3f52d3ee502486b8a4873c36b0d24e0.shtml) · [苏州市城市管理局《苏州之眼点亮金鸡湖》](https://cgj.suzhou.gov.cn/srsz/qxdt/202504/84be0326c6a5453fb967b8edf7ac5e52.shtml)

