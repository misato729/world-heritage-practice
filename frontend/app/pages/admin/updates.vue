<script setup lang="ts">
import { updateFormSchema, type AdminUpdate } from '../../../shared/schemas/service-update'
import { apiFormErrors, focusFormError } from '~/utils/apiFormErrors'

definePageMeta({ layout: 'admin', middleware: 'admin' })
const { $api } = useNuxtApp()
const endpoint = '/api/v1/admin/updates'
const { data, status, refresh } = useAsyncData('admin-service-updates',
  () => $api<{ data: AdminUpdate[] }>(endpoint), { server: false })
const form = useTemplateRef('updateForm')
const draft = reactive({ published_on: '', content: '' })
const editing = ref<AdminUpdate | null>(null)
const removing = ref<AdminUpdate | null>(null)
const busy = ref(false)
const message = ref('')
const errorMessage = ref('')

function select(item: AdminUpdate | null) {
  editing.value = item
  removing.value = null
  draft.published_on = item?.published_on ?? ''
  draft.content = item?.content ?? ''
  form.value?.clear()
  message.value = ''
  errorMessage.value = ''
}

async function mutate(action: () => Promise<unknown>, success: string, clearDraft: boolean) {
  if (busy.value) return
  busy.value = true
  message.value = ''
  errorMessage.value = ''
  try {
    await action()
    if (clearDraft) select(null)
    removing.value = null
    message.value = success
    await refresh()
  } catch (error) {
    const failure = error as { data?: { error?: { code?: string, message?: string } } }
    errorMessage.value = failure.data?.error?.message ?? '更新履歴を保存できませんでした。'
    form.value?.setErrors(apiFormErrors(error, { published_on: '日付', content: '内容' }))
    if (failure.data?.error?.code === 'update_conflict') {
      removing.value = null
      await refresh()
    }
  } finally {
    busy.value = false
  }
}

function save(event: { data: typeof draft }) {
  const item = editing.value
  return mutate(() => item
    ? $api<void>(endpoint + '/' + item.id, { method: 'PATCH', body: { ...event.data, lock_version: item.lock_version }, retry: 0 })
    : $api<unknown>(endpoint, { method: 'POST', body: event.data, retry: 0 }), '更新履歴を保存しました。', true)
}

function remove(item: AdminUpdate) {
  return mutate(() => $api<void>(endpoint + '/' + item.id, {
    method: 'DELETE', body: { lock_version: item.lock_version }, retry: 0,
  }), '更新履歴を削除しました。', editing.value?.id === item.id)
}
</script>

<template>
  <div class="updates-admin">
    <h1>更新履歴の管理</h1>
    <section class="admin-panel">
      <h2>{{ editing ? '更新履歴を編集' : '更新履歴を追加' }}</h2>
      <UForm ref="updateForm" :state="draft" :schema="updateFormSchema" @submit="save" @error="focusFormError">
        <fieldset :disabled="busy">
          <UFormField class="admin-field" name="published_on" label="日付"><UInput v-model="draft.published_on" type="date" min="0001-01-01" max="9999-12-31" /></UFormField>
          <UFormField class="admin-field" name="content" label="内容"><UTextarea v-model="draft.content" class="w-full" :rows="4" /></UFormField>
          <div class="actions">
            <button type="submit" class="admin-primary-button">保存</button>
            <button v-if="editing" type="button" class="admin-secondary-button" @click="select(null)">編集をキャンセル</button>
          </div>
        </fieldset>
      </UForm>
      <p v-if="message" role="status">{{ message }}</p>
      <p v-if="errorMessage" role="alert">{{ errorMessage }}</p>
    </section>
    <section class="admin-panel">
      <h2>登録済みの更新履歴</h2>
      <p v-if="status === 'pending' || status === 'idle'" role="status">読み込んでいます。</p>
      <p v-else-if="status === 'error'" role="alert">
        更新履歴を読み込めませんでした。<button class="admin-secondary-button" @click="refresh()">再読み込み</button>
      </p>
      <ul v-else-if="data?.data.length">
        <li v-for="item in data.data" :key="item.id">
          <time :datetime="item.published_on">{{ item.published_on.replaceAll('-', '/') }}</time>
          <p class="update-content">{{ item.content }}</p>
          <div v-if="removing?.id === item.id">
            <p>この更新履歴を削除しますか？</p>
            <div class="actions">
              <button class="admin-primary-button" :disabled="busy" @click="remove(removing)">削除する</button>
              <button class="admin-secondary-button" :disabled="busy" @click="removing = null">キャンセル</button>
            </div>
          </div>
          <div v-else class="actions">
            <button class="admin-secondary-button" :disabled="busy" @click="select(item)">編集</button>
            <button class="admin-secondary-button" :disabled="busy" @click="removing = item">削除</button>
          </div>
        </li>
      </ul>
      <p v-else>更新履歴はありません。</p>
    </section>
  </div>
</template>

<style scoped>
.updates-admin { display: grid; gap: 20px; min-width: 0; }
.admin-panel { min-width: 0; padding: clamp(16px, 3vw, 28px); }
h1 { font-size: 1.75rem; }
h2 { font-size: 1.25rem; margin-bottom: 16px; }
fieldset { display: grid; gap: 16px; min-width: 0; border: 0; padding: 0; }
.actions { display: flex; flex-wrap: wrap; gap: 10px; }
ul { list-style: none; padding: 0; }
li { padding: 16px 0; border-top: 1px solid var(--admin-line); }
.update-content { white-space: pre-wrap; overflow-wrap: anywhere; margin: 6px 0 12px; }
</style>
