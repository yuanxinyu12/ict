<script setup lang="ts">
import { computed, ref } from "vue";
import { Search } from "lucide-vue-next";
import type { Schema } from "../api/types";
const props = defineProps<{
  items: Schema["ConversationOutput"][];
  currentId?: string;
  loading: boolean;
  busy: boolean;
  error: string;
  hasMore: boolean;
}>();
const emit = defineEmits<{
  restore: [Schema["ConversationOutput"]];
  loadMore: [];
}>();
const query = ref("");
const visible = computed(() => {
  const term = query.value.trim().toLowerCase();
  return props.items.filter((item) =>
    [item.selected_order_no, item.incident_id, item.conversation_id]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
      .includes(term),
  );
});
</script>
<template>
  <section
    class="conversation-history"
    aria-label="会话记录"
    :aria-busy="loading"
  >
    <label class="history-search">
      <Search :size="14" />
      <input
        v-model="query"
        aria-label="筛选已加载会话"
        placeholder="筛选订单、事件或会话"
      />
    </label>
    <small class="history-scope">筛选当前已加载记录，可继续加载更多。</small>
    <p v-if="error" class="assistant-error" role="alert">{{ error }}</p>
    <p v-else-if="loading" class="history-no-match" role="status">
      正在读取会话…
    </p>
    <p v-else-if="!items.length" class="history-no-match">
      当前没有已保存会话。
    </p>
    <p v-else-if="!visible.length" class="history-no-match">
      没有匹配的会话，可更换关键词。
    </p>
    <button
      v-for="item in visible"
      :key="item.conversation_id"
      type="button"
      class="history-item"
      :aria-current="item.conversation_id === currentId ? 'true' : undefined"
      :disabled="busy || loading"
      @click="emit('restore', item)"
    >
      <b>{{ item.selected_order_no || item.incident_id || "未关联任务" }}</b>
      <span>{{ item.conversation_id }}</span>
      <time :datetime="item.created_at">{{
        new Date(item.created_at).toLocaleString("zh-CN", {
          month: "2-digit",
          day: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
        })
      }}</time>
    </button>
    <button
      v-if="hasMore"
      type="button"
      class="quiet"
      :disabled="loading || busy"
      @click="emit('loadMore')"
    >
      加载更多会话
    </button>
  </section>
</template>
