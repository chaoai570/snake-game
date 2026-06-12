import Sprite = laya.display.Sprite
import Loader = laya.net.Loader
import Texture = laya.resource.Texture
import Handler = laya.utils.Handler
import Browser = laya.utils.Browser
import TiledMap = laya.map.TiledMap
import Rectangle = laya.maths.Rectangle
import Stat = laya.utils.Stat
import TextFiled = laya.display.Text
import LocalStorage = laya.net.LocalStorage

/**
* Game
* 游戏入口类
*/
class Game {
    stageW: number = Browser.onQQBrowser ? Browser.width / Browser.pixelRatio : Browser.clientWidth
    stageH: number = Browser.onQQBrowser ? Browser.height / Browser.pixelRatio : Browser.clientHeight
    loading: TextFiled
    gameStartUI: GameStart
    gameMainUI: GameMain
    gameOverUI: Sprite

    nickname: string
    neturl: string
    skin: number
    gameMode: number//0单人模式，1多人模式
    gameStartTime: number = 0
    gameOvered: boolean = false
    gameFrame: number = 0
    boostCostFrame: number = 0
    boostCostInterval: number = 45
    boostCostLength: number = 3
    boostMinLength: number = 12

    beanSingleNumInit: number = 300
    beanMaxNum: number = 600
    beanNum: number = 0
    beanOrder: number = 0
    snakeDeadBeanMax: number = 72
    beans: Object = {}
    snakeSelf: Snake
    beanRandomTimer: any
    snakeAIRotationTimer: any
    snakeAIRebornTimers: Array<any> = []

    SnakeAINum: number = 5
    aiNameArr: Array<string> = ["AI_小蛇", "AI_疾风", "AI_豆豆", "AI_闪电", "AI_旋风", "AI_小黑", "AI_青锋"]

    snakeAIArr: Array<Snake> = []

    constructor() {
        this._init()
        Stat.show(200, 10)
    }

    //屏幕适配、初始化舞台
    _init(): void {
        this.stageW = 600
        this.stageH = Browser.height / Browser.width * this.stageW
        Laya.init(this.stageW, this.stageH, Laya.WebGL)
        Laya.stage.scaleMode = Laya.Stage.SCALE_SHOWALL
        Laya.stage.alignH = Laya.Stage.ALIGN_CENTER
        Laya.stage.alignV = Laya.Stage.ALIGN_MIDDLE
        Laya.stage.screenMode = Laya.Stage.SCREEN_HORIZONTAL
        Laya.stage.bgColor = "#555555"

        //加载资源
        this._load()

        //对屏幕改小改变进行监听
        Browser.window.onresize = onWindowResize
    }

    _onresizeAction(): void {
        this.loading && this.loading.pos(this.stageW / 2, this.stageH / 2)
        this.gameStartUI && this.gameStartUI.pos(this.stageW / 2, this.stageH / 2)
        this.gameMainUI && (this.gameMainUI.mask_rank.x = (this.stageW - this.gameMainUI.mask_rank.width - 10))
        this.gameMainUI && this.gameMainUI.ctrl_flash.pos(this.stageW - this.gameMainUI.ctrl_flash.width, this.stageH - this.gameMainUI.ctrl_flash.height)
        this.gameMainUI && this.gameMainUI.ctrl_back.pos(this.gameMainUI.ctrl_back.width, this.stageH - this.gameMainUI.ctrl_back.height)
        this.gameMainUI && this.gameMainUI.layoutInfoUI()
        this.gameOverUI && this.gameOverUI.size(this.stageW, this.stageH)
    }

    //加载资源
    _load(): void {
        this.loading = new TextFiled()
        this.loading.text = "正在加载资源，请稍后..."
        this.loading.color = "#000000"
        this.loading.font = "Microsoft YaHei"
        this.loading.pos(this.stageW / 2, this.stageH / 2)
        this.loading.pivot(this.loading.width / 2, this.loading.height / 2)
        Laya.stage.addChild(this.loading)

        //加载资源
        Laya.loader.load("res/atlas/images.json", Laya.Handler.create(this, () => {
            //资源加载完成则进入开始界面
            this.gameStartSence()
        }), null, Laya.Loader.ATLAS);
        Laya.loader.load("map/tile_map.png")
        Laya.loader.load("images/head1.png")
        Laya.loader.load("images/head2.png")
        Laya.loader.load("images/head3.png")
        Laya.loader.load("images/head4.png")
        Laya.loader.load("images/head5.png")
    }

    //开始界面
    gameStartSence(): void {
        this.clearGame()
        this.clearGameOverSence()
        if (this.gameStartUI) {
            this.gameStartUI.removeSelf()
            this.gameStartUI.destroy(true)
            this.gameStartUI = null
        }

        this.gameStartUI = new GameStart()
        this.gameStartUI.pos(this.stageW / 2, this.stageH / 2)
        Laya.timer.clear(this, this.bindGameStartEvent)
        Laya.timer.once(1000, this, this.bindGameStartEvent)

        Laya.stage.addChild(this.gameStartUI)
        if (this.loading) {
            this.loading.removeSelf()
            this.loading.destroy()
            this.loading = null
        }
    }

    //开始游戏，进入GameMain
    gameStart(gameMode: number): void {
        if (gameMode == 1) {
            Browser.window.alert("多人模式暂未开放")
            return
        }
        Laya.timer.clear(this, this.bindGameStartEvent)
        this.nickname = this.gameStartUI.nickname.label
        this.neturl = this.gameStartUI.neturl.label
        this.skin = this.gameStartUI.skinRadio.selectedIndex
        this.gameMode = gameMode
        LocalStorage.setItem("nickname", this.nickname)
        LocalStorage.setItem("neturl", this.neturl)
        LocalStorage.setItem("skin", this.skin + "")
        this.gameStartUI.removeSelf()
        this.gameStartUI.destroy(true)
        this.gameStartUI = null

        this.gameMain()
    }

    bindGameStartEvent(): void {
        if (!this.gameStartUI) {
            return
        }
        this.gameStartUI.btn_single.off("click", this, this.gameStart)
        this.gameStartUI.btn_net.off("click", this, this.gameStart)
        this.gameStartUI.btn_single.on("click", this, this.gameStart, [0])
        this.gameStartUI.btn_net.on("click", this, this.gameStart, [1])
    }

    //进行游戏
    gameMain(): void {
        this.clearGame()
        this.clearGameOverSence()
        this.gameOvered = false
        this.gameFrame = 0
        this.boostCostFrame = 0
        this.gameStartTime = Date.now()

        this.gameMainUI = new GameMain()
        this.gameMainUI.map.pos(this.stageW / 2, this.stageH / 2)


        this.gameMainUI.mask_rank.x = this.stageW - this.gameMainUI.mask_rank.width - 10
        this.gameMainUI.ctrl_flash.pos(this.stageW - this.gameMainUI.ctrl_flash.width - 30, this.stageH - this.gameMainUI.ctrl_flash.height)
        this.gameMainUI.ctrl_back.pos(this.gameMainUI.ctrl_back.width + 30, this.stageH - this.gameMainUI.ctrl_back.height)

        Laya.stage.addChild(this.gameMainUI)

        for (let _bean_i = 0; _bean_i < this.beanSingleNumInit; _bean_i++) {
            this.beanOrder++
            this.addBean(this.beanOrder)
        }
        this.addBeanRandom()

        this.snakeSelf = new Snake(this.skin == undefined ? undefined : this.skin + 1)
        this.snakeSelf.nickname = this.nickname || "玩家"
        this.gameMainUI.map.addChild(this.snakeSelf)

        for (let index = 0; index < this.SnakeAINum; index++) {
            this.addAISnake()
        }
        this.snakeAIRotation()
        this.updateGameStatusUI(true)

        Laya.timer.frameLoop(1, this, this.gameLoop)
    }

    //游戏主循环
    gameLoop(): void {
        if (this.gameOvered || !this.gameMainUI || !this.snakeSelf || !this.snakeSelf.alive) {
            return
        }
        this.snakeSelf.move()
        if (this.gameOvered) {
            return
        }
        this.snakeAIMove()
        if (this.gameOvered) {
            return
        }
        this.checkSnakeCollision()
        if (this.gameOvered || !this.snakeSelf) {
            return
        }
        this.mapMove()
        this.eateBean()
        this.checkBoostCost()
        this.gameFrame++
        this.updateGameStatusUI()
        // this.gameMainUI.text_kill.text = Browser.width + " " + Browser.clientWidth + " " + Browser.pixelRatio
    }

    updateGameStatusUI(force: boolean = false): void {
        if (!this.gameMainUI || !this.snakeSelf) {
            return
        }
        let aliveTime = Math.floor((Date.now() - this.gameStartTime) / 1000)
        this.gameMainUI.updateGameInfo(this.snakeSelf.snakeLength, this.snakeSelf.kill, this.formatAliveTime(aliveTime))
        if (force || this.gameFrame % 30 == 0) {
            this.gameMainUI.updateRank(this.getRankData())
        }
        if (force || this.gameFrame % 5 == 0) {
            this.gameMainUI.updateMiniMap()
        }
    }

    getRankData(): Array<any> {
        let rankData: Array<any> = []
        if (this.isSnakeActive(this.snakeSelf)) {
            rankData.push({
                name: this.snakeSelf.nickname || "玩家"
                , length: this.snakeSelf.snakeLength
                , isSelf: true
            })
        }
        for (let index = 0; index < this.snakeAIArr.length; index++) {
            let snakeAI = this.snakeAIArr[index]
            if (!this.isSnakeActive(snakeAI)) {
                continue
            }
            rankData.push({
                name: snakeAI.nickname || ("AI_" + (index + 1))
                , length: snakeAI.snakeLength
                , isSelf: false
            })
        }
        rankData.sort((a, b) => {
            return b.length - a.length
        })
        return rankData
    }

    checkBoostCost(): void {
        if (!this.isSnakeActive(this.snakeSelf)) {
            this.boostCostFrame = 0
            return
        }
        if (this.snakeSelf.speedNow != "fast") {
            this.boostCostFrame = 0
            return
        }
        if (this.snakeSelf.snakeLength <= this.boostMinLength || this.snakeSelf.bodyArr.length <= 1) {
            this.snakeSelf.speedNow = "slow"
            this.boostCostFrame = 0
            return
        }
        this.boostCostFrame++
        if (this.boostCostFrame < this.boostCostInterval) {
            return
        }
        this.boostCostFrame = 0
        let cost = Math.min(this.boostCostLength, this.snakeSelf.snakeLength - this.boostMinLength)
        if (cost <= 0) {
            this.snakeSelf.speedNow = "slow"
            return
        }
        this.dropBoostCostBean(this.snakeSelf)
        this.snakeSelf.snakeLength -= cost
        this.snakeSelf.eatBean = 0
        this.snakeSelf.trimBodyToLength()
        if (this.snakeSelf.snakeLength <= this.boostMinLength || this.snakeSelf.bodyArr.length <= 1) {
            this.snakeSelf.speedNow = "slow"
        }
    }

    dropBoostCostBean(snake: Snake): void {
        if (!snake || !this.gameMainUI) {
            return
        }
        let tail: Sprite = snake.bodyArr.length > 0 ? snake.bodyArr[snake.bodyArr.length - 1] : snake
        if (!tail) {
            return
        }
        this.addDeadBean(tail.x, tail.y)
    }

    eateBean(): void {
        for (let key in this.beans) {
            let bean: Bean = this.beans[key]
            if (!bean || !bean.visible) {
                continue
            }
            // if (bean.haveEaten) {//确定了有被吃对象
            //     let x = (bean.speed) * Math.cos(Math.atan2(bean.eatenInitPos["y"] - bean.y, bean.eatenInitPos["x"] - bean.x))
            //     let y = (bean.speed) * Math.sin(Math.atan2(bean.eatenInitPos["y"] - bean.y, bean.eatenInitPos["x"] - bean.x))
            //     bean.x += x
            //     bean.y += y
            //     bean.eatenPos["x"] += x
            //     bean.eatenPos["x"] += y
            //     // console.log(distance(bean.eatenPos["x"], bean.eatenPos["y"], bean.eatenInitPos["x"], bean.eatenInitPos["x"]))
            //     if (distance(bean.x, bean.y, bean.eatenInitPos["x"], bean.eatenInitPos["y"]) < bean.haveEatenDis) {
            //         bean.destroy()
            //         this.beans[key] = undefined
            //         delete this.beans[key]
            //         this.snakeSelf.snakeLength++
            //         this.snakeSelf.eatBean++
            //         this.beanNum--
            //     }
            // } else if (distance(bean.x, bean.y, this.snakeSelf.x, this.snakeSelf.y) <= (this.snakeSelf.width / 2) + 20) {
            //     bean.eatenTarget = this.snakeSelf
            //     bean.eatenInitPos["x"] = this.snakeSelf.x + this.snakeSelf.speed * 10 * Math.cos(this.snakeSelf.rotation * Math.PI / 180)
            //     bean.eatenInitPos["y"] = this.snakeSelf.y + this.snakeSelf.speed * 10 * Math.sin(this.snakeSelf.rotation * Math.PI / 180)
            //     bean.haveEaten = true
            // }
            if (this.isSnakeActive(this.snakeSelf) && distance(bean.x, bean.y, this.snakeSelf.x, this.snakeSelf.y) <= this.snakeSelf.width / 2) {
                bean.destroy()
                this.beans[key] = undefined
                delete this.beans[key]
                this.snakeSelf.snakeLength++
                this.snakeSelf.eatBean++
                this.beanNum--
                continue
            } else if (this.isSnakeActive(this.snakeSelf) && distance(bean.x, bean.y, this.snakeSelf.x, this.snakeSelf.y) <= (this.snakeSelf.width / 2) + 20) {
                bean.x += (this.snakeSelf.speed + 0.1) * Math.cos(Math.atan2(this.snakeSelf.y - bean.y, this.snakeSelf.x - bean.x))
                bean.y += (this.snakeSelf.speed + 0.1) * Math.sin(Math.atan2(this.snakeSelf.y - bean.y, this.snakeSelf.x - bean.x))
            }

            for (let index = 0; index < this.snakeAIArr.length; index++) {
                let element = this.snakeAIArr[index]
                if (!this.isSnakeActive(element)) {
                    continue
                }
                if (distance(bean.x, bean.y, element.x, element.y) <= element.width / 2) {
                    bean.destroy()
                    this.beans[key] = undefined
                    delete this.beans[key]
                    element.snakeLength++
                    element.eatBean++
                    this.beanNum--
                    break
                } else if (distance(bean.x, bean.y, element.x, element.y) <= (element.width / 2) + 20) {
                    bean.x += (bean.speed) * Math.cos(Math.atan2(element.y - bean.y, element.x - bean.x))
                    bean.y += (bean.speed) * Math.sin(Math.atan2(element.y - bean.y, element.x - bean.x))
                }
            }
        }
    }

    //做地图相对移动，以便能让玩家的蛇始终居中
    mapMove(): void {
        let mapScale = this.snakeSelf.snakeInitSize / this.snakeSelf.snakeSize < 0.7 ? 0.7 : this.snakeSelf.snakeInitSize / this.snakeSelf.snakeSize
        // this.gameMainUI.map.x = -1 * (this.snakeSelf.x - this.stageW / 2 + this.snakeSelf.width / 2 - this.gameMainUI.map.width / 2) * mapScale
        // this.gameMainUI.map.y = -1 * (this.snakeSelf.y - this.stageH / 2 + this.snakeSelf.height / 2 - this.gameMainUI.map.height / 2) * mapScale

        this.gameMainUI.map.x = -1 * (this.snakeSelf.x + this.snakeSelf.width / 2 - this.gameMainUI.map.width / 2) * mapScale + this.stageW / 2
        this.gameMainUI.map.y = -1 * (this.snakeSelf.y + this.snakeSelf.height / 2 - this.gameMainUI.map.height / 2) * mapScale + this.stageH / 2

        this.gameMainUI.map.scale(mapScale, mapScale)

    }

    addBean(beanOrder: number, x?: number, y?: number, colorNum?: number): void {
        if (!this.gameMainUI) {
            return
        }
        let bean = new Bean(x, y, colorNum)
        bean.orderNum = beanOrder
        this.beans[beanOrder] = bean
        this.gameMainUI.map.addChild(bean)
        this.beanNum++
    }

    addBeanRandom(): void {
        if (this.beanRandomTimer) {
            clearInterval(this.beanRandomTimer)
        }
        this.beanRandomTimer = setInterval(() => {
            if (this.beanNum < this.beanMaxNum) {
                for (let index = 0; index < 20; index++) {
                    this.beanOrder++
                    this.addBean(this.beanOrder)
                }
            }
        }, 100)
    }

    snakeAIMove(): void {
        for (let index = 0; index < this.snakeAIArr.length; index++) {
            let snakeAI = this.snakeAIArr[index]
            if (!this.isSnakeActive(snakeAI)) {
                continue
            }
            snakeAI.move()
            if (!this.isSnakeActive(snakeAI)) {
                continue
            }
            let hitDis: number = 90 / snakeAI.speedObj["rotation"] * snakeAI.speed + snakeAI.width / 2
            let hitPos: Object = { x: 0, y: 0 }
            hitPos["x"] = hitDis * Math.cos(snakeAI.rotation * Math.PI / 180) + snakeAI.x
            hitPos["y"] = hitDis * Math.sin(snakeAI.rotation * Math.PI / 180) + snakeAI.y
            let hiten: Boolean = false
            //判断是否快碰撞到边界
            if (hitPos["x"] >= this.gameMainUI.map.width - snakeAI.width / 2 || hitPos["x"] <= snakeAI.width / 2
                || hitPos["y"] >= this.gameMainUI.map.height - snakeAI.width / 2 || hitPos["y"] <= snakeAI.width / 2) {
                snakeAI.avoidMapEdge()
                hiten = true
            }

            //判断是否撞倒玩家蛇
            if (!hiten && this.isSnakeActive(this.snakeSelf) && distance(hitPos["x"], hitPos["y"], this.snakeSelf.x, this.snakeSelf.y) <= this.snakeSelf.width) {
                snakeAI.reverseRotation()
                hiten = true
            }
            if (this.isSnakeActive(this.snakeSelf)) {
                for (let index = 0; index < this.snakeSelf.bodyArr.length; index++) {
                    if (hiten) break
                    let element = this.snakeSelf.bodyArr[index];
                    if (element && element.visible && distance(hitPos["x"], hitPos["y"], element.x, element.y) <= element.width) {
                        snakeAI.reverseRotation()
                        hiten = true
                    }
                }
            }

            //判断AI之间是否自己碰撞
            for (let i = 0; i < this.snakeAIArr.length; i++) {
                if (hiten) break
                let elementSnakeAI: Snake = this.snakeAIArr[i];
                if (!this.isSnakeActive(elementSnakeAI)) continue
                if (index == i) continue
                if (distance(hitPos["x"], hitPos["y"], elementSnakeAI.x, elementSnakeAI.y) <= elementSnakeAI.width) {
                    snakeAI.reverseRotation()
                    hiten = true
                }
                for (let index = 0; index < elementSnakeAI.bodyArr.length; index++) {
                    if (hiten) break
                    let element = elementSnakeAI.bodyArr[index];
                    if (element && element.visible && distance(hitPos["x"], hitPos["y"], element.x, element.y) <= element.width) {
                        snakeAI.reverseRotation()
                        hiten = true
                    }
                }
            }
        }
    }

    snakeAIRotation(): void {
        if (this.snakeAIRotationTimer) {
            clearInterval(this.snakeAIRotationTimer)
        }
        for (let index = 0; index < this.snakeAIArr.length; index++) {
            if (!this.snakeAIArr[index] || this.snakeAIArr[index].isDead) continue
            if (this.snakeAIArr[index].avoidMapEdge()) continue
            this.snakeAIArr[index].targetR = 180 - Math.random() * 360
            this.snakeAIArr[index].speedNow = Math.random() > 0.9 ? "fast" : "slow"
        }
        this.snakeAIRotationTimer = setInterval(() => {
            for (let index = 0; index < this.snakeAIArr.length; index++) {
                if (!this.snakeAIArr[index] || this.snakeAIArr[index].isDead) continue
                if (this.snakeAIArr[index].avoidMapEdge()) continue
                this.snakeAIArr[index].targetR = 180 - Math.random() * 360
                this.snakeAIArr[index].speedNow = Math.random() > 0.9 ? "fast" : "slow"
            }
        }, 3000)
    }

    addAISnake(): void {
        if (!this.gameMainUI || this.gameOvered || this.snakeAIArr.length >= this.SnakeAINum) {
            return
        }
        let map = this.gameMainUI.map
        let snakeAI: Snake = new Snake(
            Math.floor(Math.random() * (5 - 1 + 1) + 1)
            , Math.max(80, Math.min(map.width - 80, map.width * Math.random()))
            , Math.max(80, Math.min(map.height - 80, map.height * Math.random()))
        )
        snakeAI.AI = true
        snakeAI.nickname = this.aiNameArr[Math.floor(Math.random() * this.aiNameArr.length)]
        snakeAI.targetR = 180 - Math.random() * 360
        snakeAI.speedNow = Math.random() > 0.9 ? "fast" : "slow"
        this.snakeAIArr.push(snakeAI)
        map.addChild(snakeAI)
    }

    scheduleAISnakeReborn(): void {
        if (!this.gameMainUI || this.gameOvered) {
            return
        }
        let timer = setTimeout(() => {
            this.removeAIRebornTimer(timer)
            if (!this.gameMainUI || this.gameOvered || this.snakeAIArr.length >= this.SnakeAINum) {
                return
            }
            this.addAISnake()
        }, 3000)
        this.snakeAIRebornTimers.push(timer)
    }

    removeAIRebornTimer(timer: any): void {
        let timers: Array<any> = []
        for (let index = 0; index < this.snakeAIRebornTimers.length; index++) {
            if (this.snakeAIRebornTimers[index] != timer) {
                timers.push(this.snakeAIRebornTimers[index])
            }
        }
        this.snakeAIRebornTimers = timers
    }

    isSnakeActive(snake: Snake): boolean {
        return !!snake && snake.alive && !snake.isDead && !snake.cleared && snake.visible
    }

    hitSprite(a: Sprite, b: Sprite, scale: number = 0.75): boolean {
        if (!a || !b || !a.visible || !b.visible || a.width <= 0 || b.width <= 0) {
            return false
        }
        return distance(a.x, a.y, b.x, b.y) <= (a.width + b.width) / 2 * scale
    }

    hitSnakeBody(head: Snake, target: Snake): boolean {
        if (!this.isSnakeActive(head) || !this.isSnakeActive(target)) {
            return false
        }
        for (let index = 0; index < target.bodyArr.length; index++) {
            let body = target.bodyArr[index]
            if (this.hitSprite(head, body)) {
                return true
            }
        }
        return false
    }

    addDeadAI(deadAIs: Array<Snake>, killers: Array<Snake>, snake: Snake, killer?: Snake): void {
        if (!snake || snake.isDead) {
            return
        }
        let oldIndex = deadAIs.indexOf(snake)
        if (oldIndex >= 0) {
            if (!killers[oldIndex] && killer) {
                killers[oldIndex] = killer
            }
            return
        }
        deadAIs.push(snake)
        killers.push(killer)
    }

    checkSnakeCollision(): void {
        if (!this.isSnakeActive(this.snakeSelf)) {
            return
        }

        //玩家蛇头撞到AI蛇头或身体，玩家死亡
        for (let index = 0; index < this.snakeAIArr.length; index++) {
            let snakeAI = this.snakeAIArr[index]
            if (!this.isSnakeActive(snakeAI)) {
                continue
            }
            if (this.hitSprite(this.snakeSelf, snakeAI, 0.85)) {
                this.killSnake(this.snakeSelf, "撞到AI蛇头")
                return
            }
            if (this.hitSnakeBody(this.snakeSelf, snakeAI)) {
                this.killSnake(this.snakeSelf, "撞到AI蛇身体")
                return
            }
        }

        let deadAIs: Array<Snake> = []
        let killers: Array<Snake> = []

        for (let index = 0; index < this.snakeAIArr.length; index++) {
            let snakeAI = this.snakeAIArr[index]
            if (!this.isSnakeActive(snakeAI)) {
                continue
            }

            //AI蛇头撞玩家蛇身体，AI死亡，玩家击杀+1
            if (this.hitSnakeBody(snakeAI, this.snakeSelf)) {
                this.addDeadAI(deadAIs, killers, snakeAI, this.snakeSelf)
                continue
            }

            //AI蛇头撞其他AI蛇身体，该AI死亡
            for (let otherIndex = 0; otherIndex < this.snakeAIArr.length; otherIndex++) {
                let otherSnakeAI = this.snakeAIArr[otherIndex]
                if (index == otherIndex || !this.isSnakeActive(otherSnakeAI)) {
                    continue
                }
                if (this.hitSnakeBody(snakeAI, otherSnakeAI)) {
                    this.addDeadAI(deadAIs, killers, snakeAI)
                    break
                }
            }
        }

        for (let index = 0; index < deadAIs.length; index++) {
            this.killSnake(deadAIs[index], "撞到蛇身", killers[index])
        }
    }

    killSnake(snake: Snake, reason: string, killer?: Snake): void {
        if (!snake || snake.isDead || !snake.alive || snake.cleared) {
            return
        }

        snake.alive = false
        snake.isDead = true
        snake.deadReason = reason

        let finalLength = snake.snakeLength
        let finalKill = snake.kill

        if (killer && killer == this.snakeSelf && snake != this.snakeSelf && killer.alive) {
            killer.kill++
            this.gameMainUI && (this.gameMainUI.text_kill.text = killer.kill + "")
        }

        this.burstSnakeToBeans(snake)

        if (snake == this.snakeSelf) {
            snake.destroySnake()
            this.snakeSelf = null
            this.gameOver(reason, finalLength, finalKill)
        } else {
            this.removeAISnake(snake)
            snake.destroySnake()
            this.scheduleAISnakeReborn()
        }
    }

    removeAISnake(snake: Snake): void {
        let snakeAIArrNew: Array<Snake> = []
        for (let index = 0; index < this.snakeAIArr.length; index++) {
            if (this.snakeAIArr[index] && this.snakeAIArr[index] != snake) {
                snakeAIArrNew.push(this.snakeAIArr[index])
            }
        }
        this.snakeAIArr = snakeAIArrNew
    }

    burstSnakeToBeans(snake: Snake): void {
        if (!snake || !this.gameMainUI) {
            return
        }

        let beanCreated = 0
        let headBeanNum = 6
        let headRange = Math.max(16, snake.width)
        for (let index = 0; index < headBeanNum && beanCreated < this.snakeDeadBeanMax; index++) {
            let angle = Math.random() * Math.PI * 2
            let radius = Math.random() * headRange
            this.addDeadBean(snake.x + Math.cos(angle) * radius, snake.y + Math.sin(angle) * radius)
            beanCreated++
        }

        let bodyStep = 3
        for (let index = 0; index < snake.bodyArr.length && beanCreated < this.snakeDeadBeanMax; index += bodyStep) {
            let body = snake.bodyArr[index]
            if (!body || !body.visible) {
                continue
            }
            this.addDeadBean(body.x, body.y)
            beanCreated++
        }
    }

    addDeadBean(x: number, y: number): void {
        if (!this.gameMainUI || isNaN(x) || isNaN(y)) {
            return
        }
        let map = this.gameMainUI.map
        let beanX = Math.max(24, Math.min(map.width - 24, x + Math.random() * 16 - 8))
        let beanY = Math.max(24, Math.min(map.height - 24, y + Math.random() * 16 - 8))
        this.beanOrder++
        this.addBean(this.beanOrder, beanX, beanY, Math.floor(Math.random() * (6 - 1 + 1) + 1))
    }

    gameOver(reason: string = "", finalLength?: number, finalKill?: number): void {
        if (this.gameOvered) {
            return
        }
        this.gameOvered = true
        finalLength = finalLength == undefined ? (this.snakeSelf ? this.snakeSelf.snakeLength : 0) : finalLength
        finalKill = finalKill == undefined ? (this.snakeSelf ? this.snakeSelf.kill : 0) : finalKill
        let bestLength = this.getBestLength()
        if (finalLength > bestLength) {
            bestLength = finalLength
            LocalStorage.setItem("bestLength", bestLength + "")
        }
        let aliveTime = Math.floor((Date.now() - this.gameStartTime) / 1000)
        this.stopGame()
        this.gameMainUI && this.gameMainUI.dispose()
        this.showGameOverSence(finalLength, bestLength, finalKill, aliveTime)
    }

    getBestLength(): number {
        let bestLength = parseInt(LocalStorage.getItem("bestLength") || "0")
        return isNaN(bestLength) ? 0 : bestLength
    }

    stopGame(): void {
        Laya.timer.clear(this, this.gameLoop)
        if (this.beanRandomTimer) {
            clearInterval(this.beanRandomTimer)
            this.beanRandomTimer = null
        }
        if (this.snakeAIRotationTimer) {
            clearInterval(this.snakeAIRotationTimer)
            this.snakeAIRotationTimer = null
        }
        for (let index = 0; index < this.snakeAIRebornTimers.length; index++) {
            clearTimeout(this.snakeAIRebornTimers[index])
        }
        this.snakeAIRebornTimers = []
    }

    clearGame(): void {
        this.stopGame()
        this.gameMainUI && this.gameMainUI.dispose()

        if (this.snakeSelf) {
            this.snakeSelf.destroySnake()
            this.snakeSelf = null
        }
        for (let index = 0; index < this.snakeAIArr.length; index++) {
            this.snakeAIArr[index] && this.snakeAIArr[index].destroySnake()
        }
        this.snakeAIArr = []

        for (let key in this.beans) {
            this.beans[key] && this.beans[key].destroy()
            this.beans[key] = undefined
            delete this.beans[key]
        }
        this.beans = {}
        this.beanNum = 0
        this.beanOrder = 0
        this.boostCostFrame = 0

        if (this.gameMainUI) {
            this.gameMainUI.removeSelf()
            this.gameMainUI.destroy(true)
            this.gameMainUI = null
        }
        this.gameOvered = false
    }

    clearGameOverSence(): void {
        if (this.gameOverUI) {
            this.gameOverUI.removeSelf()
            this.gameOverUI.destroy(true)
            this.gameOverUI = null
        }
    }

    restartGame(): void {
        this.clearGameOverSence()
        this.clearGame()
        this.gameMain()
    }

    backToStart(): void {
        this.clearGameOverSence()
        this.clearGame()
        this.gameStartSence()
    }

    showGameOverSence(finalLength: number, bestLength: number, finalKill: number, aliveTime: number): void {
        this.clearGameOverSence()

        let layer = new Sprite()
        layer.size(this.stageW, this.stageH)
        layer.zOrder = 99999
        layer.mouseEnabled = true

        let bg = new Sprite()
        bg.graphics.drawRect(0, 0, this.stageW, this.stageH, "#000000")
        bg.alpha = 0.65
        layer.addChild(bg)

        let panelW = 360
        let panelH = 330
        let panel = new Sprite()
        panel.graphics.drawRect(0, 0, panelW, panelH, "#f7f9ff", "#2f3a4f", 2)
        panel.pos((this.stageW - panelW) / 2, (this.stageH - panelH) / 2)
        layer.addChild(panel)

        panel.addChild(this.createGameOverText("游戏结束", 0, 22, panelW, 40, 28, "#263348", "center", true))
        panel.addChild(this.createGameOverText("本局长度：" + finalLength, 70, 78, panelW - 140, 28, 20, "#263348"))
        panel.addChild(this.createGameOverText("历史最高：" + bestLength, 70, 112, panelW - 140, 28, 20, "#263348"))
        panel.addChild(this.createGameOverText("本局击杀：" + finalKill, 70, 146, panelW - 140, 28, 20, "#263348"))
        panel.addChild(this.createGameOverText("存活时间：" + this.formatAliveTime(aliveTime), 70, 180, panelW - 140, 28, 20, "#263348"))
        panel.addChild(this.createGameOverButton("重新开始", panelW / 2 - 90, 250, this.restartGame))
        panel.addChild(this.createGameOverButton("返回首页", panelW / 2 + 90, 250, this.backToStart))

        this.gameOverUI = layer
        Laya.stage.addChild(layer)
    }

    createGameOverText(text: string, x: number, y: number, w: number, h: number, size: number, color: string, align: string = "left", bold: boolean = false): TextFiled {
        let label = new TextFiled()
        label.text = text
        label.font = "Microsoft YaHei"
        label.fontSize = size
        label.color = color
        label.bold = bold
        label.width = w
        label.height = h
        label.align = align
        label.valign = "middle"
        label.pos(x, y)
        return label
    }

    createGameOverButton(text: string, x: number, y: number, callback: Function): Sprite {
        let btn = new Sprite()
        btn.size(150, 44)
        btn.pivot(75, 22)
        btn.pos(x, y)
        btn.mouseEnabled = true
        btn.graphics.drawRect(0, 0, 150, 44, "#2f78ff", "#1f5ecc", 1)

        let label = this.createGameOverText(text, 0, 0, 150, 44, 20, "#ffffff", "center", true)
        btn.addChild(label)
        btn.on("click", this, callback)
        return btn
    }

    formatAliveTime(time: number): string {
        let minute = Math.floor(time / 60)
        let second = time % 60
        return (minute < 10 ? "0" + minute : minute + "") + ":" + (second < 10 ? "0" + second : second + "")
    }
}

//当屏幕大小改变时回调
function onWindowResize() {
    game.stageW = Browser.onQQBrowser ? Browser.width / Browser.pixelRatio : Browser.width / Browser.pixelRatio
    game.stageH = Browser.onQQBrowser ? Browser.height / Browser.pixelRatio : Browser.height / Browser.pixelRatio

    Laya.stage.size(game.stageW, game.stageH)

    //屏幕大小改变时发生的改变
    game._onresizeAction()
}

//计算距离
function distance(x1, y1, x2, y2): number {
    return Math.sqrt((x1 - x2) * (x1 - x2) + (y1 - y2) * (y1 - y2))
}

let game = new Game()
