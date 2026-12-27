/**
 * 空间站分阶段爆炸视图（拆解与组装）控制器
 * --------------------------------------------------------------------------
 * 职责边界（与 TimelineController 完全解耦）：
 * - 不干涉任何舱段的可见性（visible）或时间轴生长状态。
 * - 仅依据当前拆解程度 explodeAmount ∈ [0, 1] 和各部件 userData.stage / explodeOffset，
 *   计算“先外部飞船、后实验舱、最后核心舱”的分阶段错峰滑出位移，并叠加到 basePosition 之上。
 *
 * 拆解阶段划分：
 *   Stage 1 [0.00 -> 0.45]：外部访问飞船率先脱离对接口（神舟前向/径向、天舟后向）
 *   Stage 2 [0.32 -> 0.84]：实验舱沿各自对接轴平稳滑出（问天、梦天）
 *   Stage 3 [0.68 -> 1.00]：核心舱微距抬升/展开机械细节（以及独立神舟阶段的三舱段内部拆解）
 */

import * as THREE from 'three';

const STAGE_WINDOWS = {
  1: { start: 0.0, end: 0.46 },
  2: { start: 0.30, end: 0.84 },
  3: { start: 0.66, end: 1.0 },
};

function smoothstep(edge0, edge1, x) {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export class ExplodeController {
  constructor() {
    this.amount = 0;        // 当前平滑后的拆解程度 [0, 1]
    this.targetAmount = 0;  // 用户滑块设定的目标拆解程度 [0, 1]
  }

  setTarget(value) {
    this.targetAmount = THREE.MathUtils.clamp(value, 0, 1);
  }

  setImmediate(value) {
    const clamped = THREE.MathUtils.clamp(value, 0, 1);
    this.amount = clamped;
    this.targetAmount = clamped;
  }

  /**
   * 计算某一部件在当前全局拆解程度下的局部展开系数 [0, 1]
   */
  getPartFactor(stage) {
    const win = STAGE_WINDOWS[stage] || STAGE_WINDOWS[2];
    return smoothstep(win.start, win.end, this.amount);
  }

  /**
   * 获取当前拆解阶段的人类可读状态说明（供 HUD 实时显示）
   */
  getStageSummary() {
    const v = this.targetAmount;
    if (v < 0.02) return { level: 0, label: '完全组装状态（在轨对接构型）' };
    if (v < 0.35) return { level: 1, label: '阶段 1/3 · 外部飞船脱离对接口' };
    if (v < 0.72) return { level: 2, label: '阶段 2/3 · 实验舱沿对接轴滑出展开' };
    return { level: 3, label: '阶段 3/3 · 全构型完全拆解视图' };
  }

  /**
   * 逐帧更新所有部件最终 transform：
   *   finalPosition = userData.basePosition + userData.explodeOffsetVec * stageFactor
   *   finalRotation = userData.baseRotation
   * 同时处理独立神舟三舱段子拆解与柔性太阳翼微微偏转，增强机械拆解观感。
   */
  update(parts, dt, elapsed) {
    const smooth = 1 - Math.exp(-dt * 8.5);
    this.amount += (this.targetAmount - this.amount) * smooth;
    if (Math.abs(this.amount - this.targetAmount) < 0.0005) {
      this.amount = this.targetAmount;
    }

    for (const part of Object.values(parts)) {
      const ud = part.userData;
      const factor = this.getPartFactor(ud.stage);
      ud.currentExplodeFactor = factor;

      // 严格遵循叠加公式：时间轴基准位置 + 爆炸视图偏移向量 * 阶段因子
      part.position.copy(ud.basePosition).addScaledVector(ud.explodeOffsetVec, factor);
      part.rotation.copy(ud.baseRotation);

      // 1999–2011 独立神舟飞船：拆解时展示 轨道舱 / 返回舱 / 推进舱 内部三舱分离
      if (ud.subExplodeTargets && part.visible) {
        const subFactor = smoothstep(0.05, 0.95, this.amount);
        for (const sub of ud.subExplodeTargets) {
          sub.obj.position.z = sub.baseZ + sub.offsetZ * subFactor;
        }
      }

      // 大型柔性太阳翼在拆解阶段微微旋转对日角度，展现 α/β 双自由度驱动机构
      if (ud.solarPivot) {
        const baseTilt = Math.sin(elapsed * 0.25) * 0.04;
        const explodeTwist = factor * THREE.MathUtils.degToRad(22);
        if (ud.id === 'wentian' || ud.id === 'coreExtension') {
          ud.solarPivot.rotation.x = baseTilt + explodeTwist;
        } else if (ud.id === 'mengtian') {
          ud.solarPivot.rotation.x = -baseTilt - explodeTwist;
        } else if (ud.id === 'tianhe' || ud.id === 'xuntian') {
          ud.solarPivot.rotation.z = baseTilt * 0.6 + factor * THREE.MathUtils.degToRad(16);
        }
      }
    }
  }
}
