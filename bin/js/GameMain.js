var __extends = (this && this.__extends) || function (d, b) {
    for (var p in b) if (b.hasOwnProperty(p)) d[p] = b[p];
    function __() { this.constructor = d; }
    d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
};
/**
 * GameMain extends ui.GameMainUI
 */
var GameMain = (function (_super) {
    __extends(GameMain, _super);
    function GameMain() {
        _super.call(this);
        this.keySpaceDown = false;
        this.rankLabels = [];
        this.miniMapW = 120;
        this.miniMapH = 70;
        this.init();
    }
    GameMain.prototype.init = function () {
        this.ctrl_flash.on("mousedown", this.ctrl_flash, this.ctrlFlashDown);
        this.ctrl_flash.on("mouseup", this.ctrl_flash, this.ctrlFlashUp);
        this.ctrl_flash.on("touchstart", this.ctrl_flash, this.ctrlFlashDown);
        this.ctrl_flash.on("touchend", this.ctrl_flash, this.ctrlFlashUp);
        Laya.stage.on("mouseup", this, this.ctrlRockerUp);
        Laya.stage.on("mousemove", this, this.ctrlRockerDown);
        Laya.stage.on("touchend", this, this.ctrlRockerUp);
        Laya.stage.on("touchmove", this, this.ctrlRockerDown);
        Laya.stage.on("keydown", this, this.keyDown);
        Laya.stage.on("keyup", this, this.keyUp);
        this.initInfoUI();
    };
    GameMain.prototype.dispose = function () {
        this.ctrl_flash.off("mousedown", this.ctrl_flash, this.ctrlFlashDown);
        this.ctrl_flash.off("mouseup", this.ctrl_flash, this.ctrlFlashUp);
        this.ctrl_flash.off("touchstart", this.ctrl_flash, this.ctrlFlashDown);
        this.ctrl_flash.off("touchend", this.ctrl_flash, this.ctrlFlashUp);
        Laya.stage.off("mouseup", this, this.ctrlRockerUp);
        Laya.stage.off("mousemove", this, this.ctrlRockerDown);
        Laya.stage.off("touchend", this, this.ctrlRockerUp);
        Laya.stage.off("touchmove", this, this.ctrlRockerDown);
        Laya.stage.off("keydown", this, this.keyDown);
        Laya.stage.off("keyup", this, this.keyUp);
    };
    GameMain.prototype.initInfoUI = function () {
        this.text_time = this.createText(10, 42, 140, 20, 12, "#ffffff");
        this.text_time.text = "时间：00:00";
        this.addChild(this.text_time);
        this.rankTitle = this.createText(0, 6, this.mask_rank.width, 18, 13, "#ffffff", "center", true);
        this.rankTitle.text = "排行榜";
        this.mask_rank.addChild(this.rankTitle);
        for (var index = 0; index < 6; index++) {
            var label = this.createText(5, 28 + index * 17, this.mask_rank.width - 10, 16, 11, "#ffffff");
            label.text = "";
            this.rankLabels.push(label);
            this.mask_rank.addChild(label);
        }
        this.miniMap = new laya.display.Sprite();
        this.miniMap.size(this.miniMapW, this.miniMapH);
        this.miniMap.alpha = 0.82;
        this.addChild(this.miniMap);
        this.layoutInfoUI();
    };
    GameMain.prototype.createText = function (x, y, w, h, size, color, align, bold) {
        if (align === void 0) { align = "left"; }
        if (bold === void 0) { bold = false; }
        var text = new laya.display.Text();
        text.font = "Microsoft YaHei";
        text.fontSize = size;
        text.color = color;
        text.bold = bold;
        text.width = w;
        text.height = h;
        text.align = align;
        text.valign = "middle";
        text.stroke = 1;
        text.strokeColor = "#1b2430";
        text.pos(x, y);
        return text;
    };
    GameMain.prototype.layoutInfoUI = function () {
        if (this.miniMap) {
            var miniMapY = this.mask_rank.y + this.mask_rank.height + 8;
            if (miniMapY + this.miniMapH > game.stageH - 8) {
                miniMapY = Math.max(8, game.stageH - this.miniMapH - 8);
            }
            this.miniMap.pos(game.stageW - this.miniMapW - 10, miniMapY);
        }
    };
    GameMain.prototype.updateGameInfo = function (length, kill, aliveTime) {
        this.text_length.text = length + "";
        this.text_kill.text = kill + "";
        this.text_time.text = "时间：" + aliveTime;
    };
    GameMain.prototype.updateRank = function (rankData) {
        for (var index = 0; index < this.rankLabels.length; index++) {
            if (rankData[index]) {
                var item = rankData[index];
                var prefix = item.isSelf ? "* " : "";
                this.rankLabels[index].color = item.isSelf ? "#ffd45a" : "#ffffff";
                this.rankLabels[index].text = (index + 1) + "." + prefix + item.name + " " + item.length;
            }
            else {
                this.rankLabels[index].text = "";
            }
        }
    };
    GameMain.prototype.updateMiniMap = function () {
        if (!this.miniMap || !game.gameMainUI || !game.gameMainUI.map) {
            return;
        }
        var map = game.gameMainUI.map;
        this.miniMap.graphics.clear();
        this.miniMap.graphics.drawRect(0, 0, this.miniMapW, this.miniMapH, "#111827", "#ffffff", 1);
        var scaleX = (this.miniMapW - 8) / map.width;
        var scaleY = (this.miniMapH - 8) / map.height;
        if (game.isSnakeActive(game.snakeSelf)) {
            this.drawMiniMapDot(game.snakeSelf.x, game.snakeSelf.y, scaleX, scaleY, "#ff3b30", 4);
        }
        for (var index = 0; index < game.snakeAIArr.length; index++) {
            var snakeAI = game.snakeAIArr[index];
            if (game.isSnakeActive(snakeAI)) {
                this.drawMiniMapDot(snakeAI.x, snakeAI.y, scaleX, scaleY, "#34d399", 3);
            }
        }
    };
    GameMain.prototype.drawMiniMapDot = function (x, y, scaleX, scaleY, color, radius) {
        var dotX = 4 + x * scaleX;
        var dotY = 4 + y * scaleY;
        dotX = Math.max(4, Math.min(this.miniMapW - 4, dotX));
        dotY = Math.max(4, Math.min(this.miniMapH - 4, dotY));
        this.miniMap.graphics.drawCircle(dotX, dotY, radius, color);
    };
    GameMain.prototype.keyUp = function (e) {
        if (e.keyCode == 32) {
            this.ctrlFlashUp();
        }
    };
    GameMain.prototype.keyDown = function (e) {
        if (e.keyCode == 32) {
            this.ctrlFlashDown();
        }
    };
    GameMain.prototype.ctrlFlashDown = function () {
        if (game.snakeSelf && game.snakeSelf.alive && !game.gameOvered) {
            game.snakeSelf.speedNow = "fast";
        }
    };
    GameMain.prototype.ctrlFlashUp = function () {
        if (game.snakeSelf && game.snakeSelf.alive && !game.gameOvered) {
            game.snakeSelf.speedNow = "slow";
        }
    };
    GameMain.prototype.ctrlRockerUp = function () {
        if (Laya.stage.mouseX <= game.stageW / 1.5) {
            this.ctrl_rocker.visible = true;
            this.ctrl_rocker_move.visible = false;
        }
    };
    GameMain.prototype.ctrlRockerDown = function () {
        if (Laya.stage.mouseX <= game.stageW / 1.5) {
            this.ctrl_rocker.visible = false;
            this.ctrl_rocker_move.visible = true;
            if (distance(Laya.stage.mouseX, Laya.stage.mouseY, this.ctrl_back.x, this.ctrl_back.y) <= (this.ctrl_back.width / 2 - this.ctrl_rocker.width / 2)) {
                this.ctrl_rocker_move.pos(Laya.stage.mouseX, Laya.stage.mouseY);
            }
            else {
                this.ctrl_rocker_move.pos(this.ctrl_back.x + (this.ctrl_back.width / 2 - this.ctrl_rocker.width / 2) * Math.cos(Math.atan2(Laya.stage.mouseY - this.ctrl_back.y, Laya.stage.mouseX - this.ctrl_back.x)), this.ctrl_back.y + (this.ctrl_back.width / 2 - this.ctrl_rocker.width / 2) * Math.sin(Math.atan2(Laya.stage.mouseY - this.ctrl_back.y, Laya.stage.mouseX - this.ctrl_back.x)));
            }
            if (game.snakeSelf && game.snakeSelf.alive && !game.gameOvered) {
                game.snakeSelf.targetR = Math.atan2(Laya.stage.mouseY - this.ctrl_back.y, Laya.stage.mouseX - this.ctrl_back.x) * 180 / Math.PI;
            }
        }
    };
    return GameMain;
}(ui.GameMainUI));
//# sourceMappingURL=GameMain.js.map