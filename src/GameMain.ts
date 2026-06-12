/**
 * GameMain extends ui.GameMainUI
 */
class GameMain extends ui.GameMainUI {

    keySpaceDown: boolean = false
    text_time: laya.display.Text
    rankTitle: laya.display.Text
    rankLabels: Array<laya.display.Text> = []
    miniMap: laya.display.Sprite
    miniMapW: number = 120
    miniMapH: number = 70

    constructor() {
        super()
        this.init()
    }

    init(): void {
        this.ctrl_flash.on("mousedown", this.ctrl_flash, this.ctrlFlashDown)
        this.ctrl_flash.on("mouseup", this.ctrl_flash, this.ctrlFlashUp)
        this.ctrl_flash.on("touchstart", this.ctrl_flash, this.ctrlFlashDown)
        this.ctrl_flash.on("touchend", this.ctrl_flash, this.ctrlFlashUp)
        Laya.stage.on("mouseup", this, this.ctrlRockerUp)
        Laya.stage.on("mousemove",this, this.ctrlRockerDown)
        Laya.stage.on("touchend", this, this.ctrlRockerUp)
        Laya.stage.on("touchmove", this, this.ctrlRockerDown)
        Laya.stage.on("keydown",this,this.keyDown)
        Laya.stage.on("keyup",this,this.keyUp)
        this.initInfoUI()
    }

    dispose(): void {
        this.ctrl_flash.off("mousedown", this.ctrl_flash, this.ctrlFlashDown)
        this.ctrl_flash.off("mouseup", this.ctrl_flash, this.ctrlFlashUp)
        this.ctrl_flash.off("touchstart", this.ctrl_flash, this.ctrlFlashDown)
        this.ctrl_flash.off("touchend", this.ctrl_flash, this.ctrlFlashUp)
        Laya.stage.off("mouseup", this, this.ctrlRockerUp)
        Laya.stage.off("mousemove", this, this.ctrlRockerDown)
        Laya.stage.off("touchend", this, this.ctrlRockerUp)
        Laya.stage.off("touchmove", this, this.ctrlRockerDown)
        Laya.stage.off("keydown", this, this.keyDown)
        Laya.stage.off("keyup", this, this.keyUp)
    }

    initInfoUI(): void {
        this.text_time = this.createText(10, 42, 140, 20, 12, "#ffffff")
        this.text_time.text = "时间：00:00"
        this.addChild(this.text_time)

        this.rankTitle = this.createText(0, 6, this.mask_rank.width, 18, 13, "#ffffff", "center", true)
        this.rankTitle.text = "排行榜"
        this.mask_rank.addChild(this.rankTitle)
        for (let index = 0; index < 6; index++) {
            let label = this.createText(5, 28 + index * 17, this.mask_rank.width - 10, 16, 11, "#ffffff")
            label.text = ""
            this.rankLabels.push(label)
            this.mask_rank.addChild(label)
        }

        this.miniMap = new laya.display.Sprite()
        this.miniMap.size(this.miniMapW, this.miniMapH)
        this.miniMap.alpha = 0.82
        this.addChild(this.miniMap)
        this.layoutInfoUI()
    }

    createText(x: number, y: number, w: number, h: number, size: number, color: string, align: string = "left", bold: boolean = false): laya.display.Text {
        let text = new laya.display.Text()
        text.font = "Microsoft YaHei"
        text.fontSize = size
        text.color = color
        text.bold = bold
        text.width = w
        text.height = h
        text.align = align
        text.valign = "middle"
        text.stroke = 1
        text.strokeColor = "#1b2430"
        text.pos(x, y)
        return text
    }

    layoutInfoUI(): void {
        if (this.miniMap) {
            let miniMapY = this.mask_rank.y + this.mask_rank.height + 8
            if (miniMapY + this.miniMapH > game.stageH - 8) {
                miniMapY = Math.max(8, game.stageH - this.miniMapH - 8)
            }
            this.miniMap.pos(game.stageW - this.miniMapW - 10, miniMapY)
        }
    }

    updateGameInfo(length: number, kill: number, aliveTime: string): void {
        this.text_length.text = length + ""
        this.text_kill.text = kill + ""
        this.text_time.text = "时间：" + aliveTime
    }

    updateRank(rankData: Array<any>): void {
        for (let index = 0; index < this.rankLabels.length; index++) {
            if (rankData[index]) {
                let item = rankData[index]
                let prefix = item.isSelf ? "* " : ""
                this.rankLabels[index].color = item.isSelf ? "#ffd45a" : "#ffffff"
                this.rankLabels[index].text = (index + 1) + "." + prefix + item.name + " " + item.length
            } else {
                this.rankLabels[index].text = ""
            }
        }
    }

    updateMiniMap(): void {
        if (!this.miniMap || !game.gameMainUI || !game.gameMainUI.map) {
            return
        }
        let map = game.gameMainUI.map
        this.miniMap.graphics.clear()
        this.miniMap.graphics.drawRect(0, 0, this.miniMapW, this.miniMapH, "#111827", "#ffffff", 1)
        let scaleX = (this.miniMapW - 8) / map.width
        let scaleY = (this.miniMapH - 8) / map.height
        if (game.isSnakeActive(game.snakeSelf)) {
            this.drawMiniMapDot(game.snakeSelf.x, game.snakeSelf.y, scaleX, scaleY, "#ff3b30", 4)
        }
        for (let index = 0; index < game.snakeAIArr.length; index++) {
            let snakeAI = game.snakeAIArr[index]
            if (game.isSnakeActive(snakeAI)) {
                this.drawMiniMapDot(snakeAI.x, snakeAI.y, scaleX, scaleY, "#34d399", 3)
            }
        }
    }

    drawMiniMapDot(x: number, y: number, scaleX: number, scaleY: number, color: string, radius: number): void {
        let dotX = 4 + x * scaleX
        let dotY = 4 + y * scaleY
        dotX = Math.max(4, Math.min(this.miniMapW - 4, dotX))
        dotY = Math.max(4, Math.min(this.miniMapH - 4, dotY))
        this.miniMap.graphics.drawCircle(dotX, dotY, radius, color)
    }

    keyUp(e):void {
        if(e.keyCode == 32){
            this.ctrlFlashUp()
        }
    }
    keyDown(e):void {
        if(e.keyCode == 32){
            this.ctrlFlashDown()
        }
    }

    ctrlFlashDown(): void {
        if (game.snakeSelf && game.snakeSelf.alive && !game.gameOvered) {
            game.snakeSelf.speedNow = "fast"
        }
    }
    ctrlFlashUp(): void {
        if (game.snakeSelf && game.snakeSelf.alive && !game.gameOvered) {
            game.snakeSelf.speedNow = "slow"
        }
    }

    ctrlRockerUp(): void {
        if (Laya.stage.mouseX <= game.stageW / 1.5) {
            this.ctrl_rocker.visible = true
            this.ctrl_rocker_move.visible = false
        }
    }
    ctrlRockerDown(): void {
        if (Laya.stage.mouseX <= game.stageW / 1.5) {
            this.ctrl_rocker.visible = false
            this.ctrl_rocker_move.visible = true
            if (distance(Laya.stage.mouseX, Laya.stage.mouseY, this.ctrl_back.x, this.ctrl_back.y) <= (this.ctrl_back.width / 2 - this.ctrl_rocker.width / 2)) {
                this.ctrl_rocker_move.pos(Laya.stage.mouseX, Laya.stage.mouseY)
            } else {
                this.ctrl_rocker_move.pos(
                    this.ctrl_back.x + (this.ctrl_back.width / 2 - this.ctrl_rocker.width / 2) * Math.cos(Math.atan2(Laya.stage.mouseY - this.ctrl_back.y, Laya.stage.mouseX - this.ctrl_back.x))
                    ,
                    this.ctrl_back.y + (this.ctrl_back.width / 2 - this.ctrl_rocker.width / 2) * Math.sin(Math.atan2(Laya.stage.mouseY - this.ctrl_back.y, Laya.stage.mouseX - this.ctrl_back.x))
                )
            }
            if (game.snakeSelf && game.snakeSelf.alive && !game.gameOvered) {
                game.snakeSelf.targetR = Math.atan2(Laya.stage.mouseY - this.ctrl_back.y, Laya.stage.mouseX - this.ctrl_back.x) * 180 / Math.PI
            }
        }
    }

    
}
