<script setup lang="ts">
import { ref, nextTick } from "vue";
import {
  X,
  ArrowUp,
  ArrowUpRight,
  Sparkles,
  MessageSquareText,
} from "lucide-vue-next";
import { useOps } from "../stores/ops";
import { label } from "../lib/format";
const ops = useOps(),
  message = ref(""),
  feed = ref<HTMLElement>();
async function send() {
  const value = message.value.trim();
  if (!value) return;
  await ops.chat(value);
  if (!ops.error) message.value = "";
  await nextTick();
  feed.value?.scrollTo({ top: feed.value.scrollHeight, behavior: "smooth" });
}
</script>
<template>
  <aside
    v-if="ops.assistantOpen"
    class="assistant-panel"
    aria-label="智能协作面板"
  >
    <header>
      <span class="assistant-mark"><Sparkles :size="21" /></span>
      <div>
        <b>运筹协作助手</b
        ><small>{{
          ops.mode === "demo"
            ? "本地规则演示 · 非真实模型调用"
            : "业务后端统一调用 · AI模式待核实"
        }}</small>
      </div>
      <button
        class="icon-button"
        aria-label="关闭助手"
        @click="ops.assistantOpen = false"
      >
        <X :size="20" />
      </button>
    </header>
    <div ref="feed" class="chat-feed">
      <p v-if="ops.error" class="assistant-error">{{ ops.error }}</p>
      <div class="assistant-intro">
        <span class="eyebrow">CALM INTELLIGENCE</span>
        <h3>让每一次异常，<br />都有下一步。</h3>
        <p>
          描述现场情况，或围绕当前事件继续处置。处理结果以业务服务确认的数据为准。
        </p>
      </div>
      <div class="chat-context">
        <MessageSquareText :size="17" />
        <div>
          <b>{{
            ops.chatIncidentId || ops.chatOrderNo || "尚未选择关联任务"
          }}</b
          ><small
            >{{ ops.conversationId ? "同一会话多轮补充" : "新异常描述" }} ·
            {{ ops.chatStateLabel }}</small
          >
        </div>
      </div>
      <details class="ai-runtime-status">
        <summary>
          {{
            ops.mode === "demo"
              ? "运行说明：本地规则演示"
              : ops.runtime.reachable
                ? "运行说明：后端可访问"
                : "运行说明：后端尚未核实"
          }}
        </summary>
        <p>
          {{
            ops.mode === "demo"
              ? "演示数据与规则均在独立 Mock 层，不代表真实 AI 理解能力。"
              : ops.runtime.agentMode === "local"
                ? "后端报告 local 模式，属于本地规则模拟。"
                : ops.runtime.agentMode === "direct_ai"
                  ? "后端报告 direct_ai 模式；是否使用真实模型仍需部署方提供调用验收证据。"
                  : "Direct AI 接线代码已交付，当前部署及真实模型调用尚未核实。"
          }}
        </p>
        <small>真实模型联调：未验收 · 云端端到端：未验收</small>
      </details>
      <article
        v-for="(m, i) in ops.messages"
        :key="i"
        class="chat-message"
        :class="m.role"
      >
        <small>{{ m.role === "user" ? "您" : "运筹助手" }}</small>
        <p>{{ m.text }}</p>
      </article>
      <div v-if="ops.chatJob" class="job-progress">
        <span class="status-dot" /> {{ label(ops.chatJob.job_status)
        }}<small>{{ ops.chatJob.job_id }}</small>
      </div>
      <button
        v-if="ops.chatHasPending && !ops.polling"
        class="secondary full"
        :disabled="ops.busy"
        @click="ops.recover"
      >
        恢复本轮查询
      </button>
      <section v-if="ops.chatGeneration" class="chat-calculation-outcome">
        <b>{{
          ops.chatGeneration.solution_status === "FEASIBLE"
            ? "候选计算已返回"
            : "本次搜索范围内无可行候选"
        }}</b>
        <p
          v-for="(reason, index) in ops.chatGeneration.infeasible_reasons"
          :key="index"
        >
          {{ reason.message }}
        </p>
        <small>计算作业结束不代表已经批准、生效或完成配送。</small>
      </section>
      <section
        v-if="ops.chatResult"
        class="chat-business-result"
        aria-label="AI业务结果"
      >
        <b>{{ ops.chatStateLabel }}</b>
        <p>下一步：{{ label(ops.chatResult.next_action) }}</p>
        <small v-if="ops.chatResult.business_state === 'ACTIVE'"
          >计划生效不等于配送完成，仍需逐站执行与反馈。</small
        ><small
          v-if="
            ops.chatResult.business_state === 'PROCESSING' &&
            !ops.chatHasPending
          "
          >关联计算已返回；服务端本轮业务状态仍为
          PROCESSING，可主动继续或查看结果。</small
        ><small
          v-if="
            ops.chatResult.business_state === 'NEEDS_INFO' &&
            ops.chatResult.next_action !== 'ASK_USER'
          "
          >请按下一步操作处理，并非一律需要继续填写字段。</small
        ><button
          v-if="ops.chatContinueLabel"
          class="secondary full"
          :disabled="ops.busy"
          @click="ops.continueChat"
        >
          {{ ops.chatContinueLabel }}
        </button>
        <details v-if="ops.chatResult.evidence_refs.length">
          <summary>业务证据引用</summary>
          <ul>
            <li v-for="ref in ops.chatResult.evidence_refs" :key="ref">
              {{ ref }}
            </li>
          </ul>
        </details>
      </section>
      <section
        v-if="
          ops.chatResult?.incident_id &&
          ops.workspace?.incident.incident_id === ops.chatResult.incident_id
        "
        class="chat-confirmed-facts"
        aria-label="已确认异常信息"
      >
        <span class="eyebrow">业务系统已保存</span
        ><b
          >{{ ops.workspace.incident.incident_id }} / V{{
            ops.workspace.incident.incident_version
          }}</b
        >
        <p>
          {{ label(ops.workspace.incident.event_type) }} ·
          {{ ops.workspace.incident.vehicle_id }} ·
          {{
            ops.workspace.incident.delay_minutes == null
              ? "延误待确认"
              : ops.workspace.incident.delay_minutes + " 分钟"
          }}
        </p>
        <small
          >{{ label(ops.workspace.incident.status) }} ·
          {{ ops.workspace.incident.description }}</small
        >
      </section>
      <RouterLink
        v-if="
          ops.chatResult?.plan_ids.length &&
          ops.workspace?.plans.length &&
          !ops.isDriver
        "
        to="/plans"
        class="text-link"
        @click="ops.assistantOpen = false"
        >查看恢复候选 <ArrowUpRight :size="16"
      /></RouterLink>
      <RouterLink
        v-if="
          ops.chatResult &&
          ops.isDriver &&
          ['WAITING_ACK', 'ACTIVE'].includes(ops.chatResult.business_state)
        "
        to="/driver"
        class="text-link"
        @click="ops.assistantOpen = false"
        >查看任务调整与执行反馈 <ArrowUpRight :size="16"
      /></RouterLink>
      <RouterLink
        v-if="
          ops.chatResult &&
          !ops.isDriver &&
          ['VERIFY_WINDOW', 'MANUAL_REVIEW'].includes(
            ops.chatResult.next_action,
          )
        "
        to="/incidents"
        class="text-link"
        @click="ops.assistantOpen = false"
        >前往异常工作台核实 <ArrowUpRight :size="16"
      /></RouterLink>
      <button
        v-if="
          ops.chatResult &&
          !ops.chatContinueLabel &&
          ![
            'ASK_USER',
            'POLL',
            'WAIT_DISPATCHER',
            'WAIT_DRIVER',
            'NONE',
          ].includes(ops.chatResult.next_action)
        "
        class="quiet full"
        :disabled="ops.busy"
        @click="ops.guard(ops.refresh)"
      >
        刷新业务上下文
      </button>
    </div>
    <form class="chat-compose" @submit.prevent="send">
      <div class="chat-context-controls">
        <label
          >关联订单<select
            :value="ops.chatOrderNo"
            :disabled="ops.busy"
            @change="
              ops.setChatContext(($event.target as HTMLSelectElement).value)
            "
            :required="!ops.isDriver && !ops.chatIncidentId"
          >
            <option value="">请选择订单</option>
            <option v-for="o in ops.context?.orders" :key="o.order_no">
              {{ o.order_no }}
            </option>
          </select></label
        ><button
          type="button"
          class="quiet"
          :disabled="ops.busy"
          @click="ops.newConversation"
        >
          新会话</button
        ><button
          v-if="ops.workspace"
          type="button"
          class="quiet"
          :disabled="ops.busy"
          @click="ops.setChatContext('', ops.workspace!.incident.incident_id)"
        >
          关联当前异常
        </button>
      </div>
      <textarea
        v-model="message"
        aria-label="发送给智能助手"
        placeholder="描述异常，或询问下一步…"
        maxlength="4000"
        required
      />
      <footer>
        <small>{{
          ops.isDriver ? "请在安全停车后操作" : "只展示业务结果，不展示私有推理"
        }}</small
        ><button
          class="send-button"
          :disabled="ops.busy || ops.chatHasPending || !message.trim()"
          aria-label="发送消息"
        >
          <ArrowUp :size="19" />
        </button>
      </footer>
    </form>
  </aside>
</template>
