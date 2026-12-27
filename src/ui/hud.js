/**
 * 航天遥测风 HUD 与 3D 屏幕空间标签控制器
 * --------------------------------------------------------------------------
 * 负责绑定并同步以下交互界面：
 * 1. 底部历史时间轴滑块（1992–2025）、9 大关键节点快捷切换与自动播放演化
 * 2. 爆炸视图拆解程度滑块、3 阶段拆解指示与一键拆解/组装
 * 3. 视角预设、自动旋转开关、在轨部件清单抽屉
 * 4. 鼠标 Hover 浮窗、选中舱段详情卡与可切换的 3D 屏幕投影标签层
 */
import * as THREE from 'three';
import { TIMELINE_MILESTONES } from '../station/timeline.js';

const STAGE_NAMES = {
  1: '阶段1 · 飞船',
  2: '阶段2 · 实验舱',
  3: '阶段3 · 核心',
};

export class HudController {
  constructor(callbacks) {
    this.callbacks = callbacks;
    this.labelsVisible = true;
    this.isPlaying = false;
    this.playSpeed = 1; // 1x 或 2x
    this.selectedPartId = null;
    this.hoveredPartId = null;
    this.lastMilestoneId = null;

    this.calloutElements = new Map();
    this.tempVec = new THREE.Vector3();

    this.bindDom();
    this.renderMilestoneButtons();
    this.bindEvents();
  }

  bindDom() {
    this.el = {
      liveBadge: document.getElementById('live-badge'),
      eraBanner: document.getElementById('era-banner'),
      eraTitle: document.getElementById('era-title'),
      eraDate: document.getElementById('era-date'),
      eraConfigTag: document.getElementById('era-config-tag'),
      eraSummary: document.getElementById('era-summary'),
      telMass: document.getElementById('tel-mass'),
      telSpan: document.getElementById('tel-span'),
      telCount: document.getElementById('tel-count'),

      sunSlider: document.getElementById('sun-angle-slider'),
      sunVal: document.getElementById('sun-angle-val'),

      timelineSlider: document.getElementById('timeline-slider'),
      playBtn: document.getElementById('btn-play-timeline'),
      speedBtn: document.getElementById('btn-play-speed'),
      milestoneTrack: document.getElementById('milestone-track'),
      timelineBadge: document.getElementById('timeline-range-badge'),

      explodeSlider: document.getElementById('explode-slider'),
      explodePct: document.getElementById('explode-pct'),
      stageChips: [
        document.getElementById('stage-chip-1'),
        document.getElementById('stage-chip-2'),
        document.getElementById('stage-chip-3'),
      ],
      btnAssemble: document.getElementById('btn-assemble'),
      btnExplodeAll: document.getElementById('btn-explode-all'),

      btnLabels: document.getElementById('btn-toggle-labels'),
      btnAutoRotate: document.getElementById('btn-toggle-rotate'),
      btnPartsDrawer: document.getElementById('btn-toggle-drawer'),
      partsDrawer: document.getElementById('parts-drawer'),
      partsList: document.getElementById('parts-list'),

      inspector: document.getElementById('part-inspector'),
      inspTitle: document.getElementById('insp-title'),
      inspEn: document.getElementById('insp-en'),
      inspDate: document.getElementById('insp-date'),
      inspDim: document.getElementById('insp-dim'),
      inspStage: document.getElementById('insp-stage'),
      inspRole: document.getElementById('insp-role'),
      inspClose: document.getElementById('insp-close'),
      inspFocus: document.getElementById('insp-focus'),

      hoverTooltip: document.getElementById('hover-tooltip'),
      tooltipTitle: document.getElementById('tooltip-title'),
      tooltipDate: document.getElementById('tooltip-date'),
      labelsLayer: document.getElementById('labels-layer'),
    };
  }

  renderMilestoneButtons() {
    this.el.milestoneTrack.innerHTML = '';
    this.milestoneButtons = new Map();

    for (const m of TIMELINE_MILESTONES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = m.isFuture ? 'milestone-btn is-future' : 'milestone-btn';
      btn.dataset.id = m.id;
      btn.innerHTML = `
        <span class="milestone-year">${m.yearRange}</span>
        <span class="milestone-name">${m.shortLabel}</span>
      `;
      btn.addEventListener('click', () => {
        this.setPlaying(false);
        this.callbacks.onJumpMilestone(m.id);
      });
      this.el.milestoneTrack.appendChild(btn);
      this.milestoneButtons.set(m.id, btn);
    }
  }

  bindEvents() {
    // 1. 时间轴拖动
    this.el.timelineSlider.addEventListener('input', (e) => {
      this.setPlaying(false);
      const val = Number(e.target.value);
      this.updateTimelineTrackFill(val);
      this.callbacks.onTimelineChange(val);
    });

    // 2. 播放/暂停演化历程
    this.el.playBtn.addEventListener('click', () => {
      this.setPlaying(!this.isPlaying);
    });

    this.el.speedBtn.addEventListener('click', () => {
      this.playSpeed = this.playSpeed === 1 ? 2.2 : 1;
      this.el.speedBtn.textContent = this.playSpeed === 1 ? '1.0x' : '2.2x';
    });

    // 2.5 太阳光角实时调节
    this.el.sunSlider.addEventListener('input', (e) => {
      const deg = Number(e.target.value);
      this.el.sunVal.textContent = `${deg}°`;
      this.callbacks.onSunAngleChange(deg);
    });

    // 3. 爆炸视图拆解滑块
    this.el.explodeSlider.addEventListener('input', (e) => {
      const v = Number(e.target.value);
      this.syncExplodeUI(v);
      this.callbacks.onExplodeChange(v);
    });

    this.el.btnAssemble.addEventListener('click', () => {
      this.syncExplodeUI(0);
      this.callbacks.onExplodeTarget(0);
    });

    this.el.btnExplodeAll.addEventListener('click', () => {
      this.syncExplodeUI(1);
      this.callbacks.onExplodeTarget(1);
    });

    // 4. 视角预设按钮
    document.querySelectorAll('[data-camera-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const preset = btn.dataset.cameraPreset;
        document.querySelectorAll('[data-camera-preset]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.callbacks.onCameraPreset(preset);
      });
    });

    // 5. 开关：3D 标签 / 自动旋转 / 部件抽屉
    this.el.btnLabels.addEventListener('click', () => {
      this.labelsVisible = !this.labelsVisible;
      this.el.btnLabels.classList.toggle('active', this.labelsVisible);
      this.el.labelsLayer.style.display = this.labelsVisible ? 'block' : 'none';
    });

    this.el.btnAutoRotate.addEventListener('click', () => {
      const next = !this.el.btnAutoRotate.classList.contains('active');
      this.el.btnAutoRotate.classList.toggle('active', next);
      this.callbacks.onToggleAutoRotate(next);
    });

    this.el.btnPartsDrawer.addEventListener('click', () => {
      const hidden = this.el.partsDrawer.classList.toggle('hidden');
      this.el.btnPartsDrawer.classList.toggle('active', !hidden);
    });

    // 6. 选中部件详情卡操作
    this.el.inspClose.addEventListener('click', () => {
      this.callbacks.onSelectPart(null);
    });

    this.el.inspFocus.addEventListener('click', () => {
      if (this.selectedPartId) {
        this.callbacks.onFocusPart(this.selectedPartId);
      }
    });
  }

  setPlaying(flag) {
    this.isPlaying = flag;
    this.el.playBtn.textContent = flag ? '⏸ 暂停演化' : '▶ 播放演化';
    this.callbacks.onPlayStateChange(flag);
  }

  updateTimelineTrackFill(val) {
    const pct = (val / 1000) * 100;
    this.el.timelineSlider.style.setProperty('--timeline-pct', `${pct.toFixed(2)}%`);
  }

  syncTimeline(val, milestone, activePartsCount) {
    this.el.timelineSlider.value = String(Math.round(val));
    this.updateTimelineTrackFill(val);
    this.el.timelineBadge.textContent = `${milestone.yearRange} · ${milestone.configType}`;

    if (this.lastMilestoneId !== milestone.id) {
      this.lastMilestoneId = milestone.id;
      this.el.eraTitle.textContent = milestone.title;
      this.el.eraDate.textContent = milestone.dateLabel;
      this.el.eraConfigTag.textContent = milestone.configType;
      this.el.eraSummary.textContent = milestone.summary;
      this.el.telMass.textContent = milestone.massTons;
      this.el.telSpan.textContent = milestone.wingspan;
      this.el.eraBanner.classList.toggle('is-future', Boolean(milestone.isFuture));
      this.el.liveBadge.textContent = milestone.isFuture ? '未来规划构型' : 'LEO ~400 KM';

      for (const [id, btn] of this.milestoneButtons.entries()) {
        btn.classList.toggle('active', id === milestone.id);
      }
    }

    this.el.telCount.textContent = `${activePartsCount} 个在轨模块`;
  }

  syncExplodeUI(value) {
    const clamped = THREE.MathUtils.clamp(value, 0, 1);
    this.el.explodeSlider.value = clamped.toFixed(2);
    const pct = Math.round(clamped * 100);
    this.el.explodePct.textContent = `${pct}%`;

    const s1 = clamped > 0.04;
    const s2 = clamped > 0.32;
    const s3 = clamped > 0.68;
    const flags = [s1, s2, s3];
    this.el.stageChips.forEach((chip, idx) => {
      if (chip) chip.classList.toggle('is-active', flags[idx]);
    });
  }

  /**
   * 刷新在轨部件清单抽屉（当时间轴可见模块变化时更新）
   */
  syncActivePartsList(activeParts) {
    const key = activeParts.map((p) => `${p.userData.id}:${p.userData.name}`).join('|');
    if (key === this._lastPartsKey) return;
    this._lastPartsKey = key;

    this.el.partsList.innerHTML = '';
    for (const part of activeParts) {
      const ud = part.userData;
      const item = document.createElement('div');
      item.className = 'part-list-item';
      item.dataset.partId = ud.id;
      if (ud.id === this.selectedPartId) item.classList.add('selected');
      item.innerHTML = `
        <span>${ud.name}</span>
        <span class="part-list-stage">${STAGE_NAMES[ud.stage] || '模块'}</span>
      `;
      item.addEventListener('click', () => {
        this.callbacks.onSelectPart(ud.id);
        this.callbacks.onFocusPart(ud.id);
      });
      this.el.partsList.appendChild(item);
    }
  }

  /**
   * 同步当前选中部件的详情面板
   */
  setSelectedPart(part) {
    this.selectedPartId = part ? part.userData.id : null;

    this.el.partsList.querySelectorAll('.part-list-item').forEach((el) => {
      el.classList.toggle('selected', el.dataset.partId === this.selectedPartId);
    });

    if (!part) {
      this.el.inspector.classList.add('hidden');
      return;
    }

    const ud = part.userData;
    this.el.inspTitle.textContent = ud.name;
    this.el.inspEn.textContent = ud.englishName || '';
    this.el.inspDate.textContent = ud.launchDate;
    this.el.inspDim.textContent = ud.dimensions;
    this.el.inspStage.textContent = STAGE_NAMES[ud.stage] || '在轨模块';
    this.el.inspRole.textContent = ud.role;
    this.el.inspector.classList.remove('hidden');
  }

  /**
   * 控制鼠标悬停提示浮窗
   */
  updateHoverTooltip(part, clientX, clientY) {
    const nextId = part ? part.userData.id : null;
    if (!part) {
      if (this.hoveredPartId !== null) {
        this.hoveredPartId = null;
        this.el.hoverTooltip.classList.remove('visible');
      }
      return;
    }

    this.hoveredPartId = nextId;
    this.el.tooltipTitle.textContent = `${part.userData.name} · ${part.userData.launchDate}`;
    this.el.tooltipDate.textContent = `${part.userData.englishName || ''} · ${part.userData.dimensions}`;
    this.el.hoverTooltip.style.left = `${Math.min(clientX, window.innerWidth - 260)}px`;
    this.el.hoverTooltip.style.top = `${Math.max(clientY, 40)}px`;
    this.el.hoverTooltip.classList.add('visible');
  }

  /**
   * 每帧将可见部件的 3D labelAnchor 投影到 2D 屏幕空间，渲染 3D 指示标签
   */
  update3DLabels(parts, camera) {
    if (!this.labelsVisible) return;

    const width = window.innerWidth;
    const height = window.innerHeight;

    for (const part of Object.values(parts)) {
      const id = part.userData.id;
      let tag = this.calloutElements.get(id);

      if (!part.visible || part.scale.x < 0.25) {
        if (tag) tag.style.display = 'none';
        continue;
      }

      if (!tag) {
        tag = document.createElement('div');
        tag.className = 'part-callout';
        tag.innerHTML = `<span class="callout-dot"></span><span class="callout-name"></span><span class="callout-date"></span>`;
        tag.addEventListener('click', (e) => {
          e.stopPropagation();
          this.callbacks.onSelectPart(id);
        });
        tag.addEventListener('mouseenter', () => this.callbacks.onHoverPartFromLabel(id));
        tag.addEventListener('mouseleave', () => this.callbacks.onHoverPartFromLabel(null));
        this.el.labelsLayer.appendChild(tag);
        this.calloutElements.set(id, tag);
      }

      // 计算世界坐标锚点并投影至屏幕坐标
      this.tempVec.copy(part.userData.labelAnchor || new THREE.Vector3(0, 2, 0));
      this.tempVec.applyMatrix4(part.matrixWorld);
      this.tempVec.project(camera);

      // 过滤在相机背面或超出屏幕视口的标签
      if (this.tempVec.z > 1 || this.tempVec.x < -1.05 || this.tempVec.x > 1.05 || this.tempVec.y < -1.05 || this.tempVec.y > 1.05) {
        tag.style.display = 'none';
        continue;
      }

      const sx = (this.tempVec.x * 0.5 + 0.5) * width;
      const sy = (-this.tempVec.y * 0.5 + 0.5) * height;

      // 精简日期展示（自动提取年月或规划年份区间，如 2021.4.29 / 2026–2027）
      const rawDate = String(part.userData.launchDate || '');
      const yearMatch = rawDate.match(/\d{4}(?:\.\d+(?:\.\d+)?)?(?:\s*[–-]\s*\d{4})?/);
      const shortDate = yearMatch ? yearMatch[0] : rawDate.split(' ')[0];
      tag.querySelector('.callout-name').textContent = part.userData.name;
      tag.querySelector('.callout-date').textContent = shortDate;
      tag.classList.toggle('is-selected', id === this.selectedPartId || id === this.hoveredPartId);
      tag.style.display = 'flex';
      tag.style.left = `${sx.toFixed(1)}px`;
      tag.style.top = `${sy.toFixed(1)}px`;
    }
  }

  /**
   * 自动播放演化推进时间轴
   */
  tickAutoplay(dt) {
    if (!this.isPlaying) return;
    const speed = 46 * this.playSpeed; // 约 18–22 秒完整演绎 1992–2025
    let next = this.el.timelineSlider.valueAsNumber + dt * speed;
    if (next >= 995) {
      next = 995;
      this.setPlaying(false);
    }
    this.updateTimelineTrackFill(next);
    this.callbacks.onTimelineChange(next);
  }
}
