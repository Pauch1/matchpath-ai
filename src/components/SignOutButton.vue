<template>
  <ion-button class="sign-out-btn" aria-label="Sign out" @click="openConfirm">
    <ion-icon slot="start" :icon="logOutOutline" aria-hidden="true" />
    Sign out
  </ion-button>
  <Teleport to="body">
    <dialog
      ref="dialogRef"
      class="signout-dialog"
      aria-labelledby="signout-dialog-title"
      aria-describedby="signout-dialog-desc"
      @click="onBackdropClick"
    >
      <div class="signout-card">
        <h2 id="signout-dialog-title">Sign out of MatchPath AI?</h2>
        <p id="signout-dialog-desc">You can sign back in anytime to continue.</p>
        <div class="signout-actions">
          <button type="button" class="signout-cancel" @click="closeConfirm">Cancel</button>
          <button type="button" class="signout-confirm" :disabled="busy" @click="signOut">
            {{ busy ? 'Signing out…' : 'Sign out' }}
          </button>
        </div>
      </div>
    </dialog>
  </Teleport>
</template>

<script setup lang="ts">
import { IonButton, IonIcon } from '@ionic/vue';
import { logOutOutline } from 'ionicons/icons';
import { ref } from 'vue';
import { useRouter } from 'vue-router';

import { logoutUser } from '@/services/authService';

const router = useRouter();
const dialogRef = ref<HTMLDialogElement | null>(null);
const busy = ref(false);

function openConfirm(): void {
  const el = dialogRef.value;
  if (el && !el.open) el.showModal();
}

function closeConfirm(): void {
  dialogRef.value?.close();
}

function onBackdropClick(event: MouseEvent): void {
  if (event.target === dialogRef.value) closeConfirm();
}

async function signOut(): Promise<void> {
  if (busy.value) return;
  busy.value = true;
  try {
    await logoutUser();
    closeConfirm();
    await router.replace('/login');
  } finally {
    busy.value = false;
  }
}
</script>

<style scoped>
.sign-out-btn {
  min-height: 44px;
  min-width: 44px;
  --padding-start: 10px;
  --padding-end: 10px;
}

.signout-dialog {
  padding: 0;
  margin: auto;
  border: 1px solid var(--mp-border);
  border-radius: var(--mp-radius-xl);
  background: rgba(255, 255, 255, 0.96);
  color: var(--mp-ink);
  width: min(400px, calc(100vw - 32px));
  box-shadow: 0 24px 48px -16px rgba(7, 22, 51, 0.34);
}
.signout-dialog::backdrop {
  background: rgba(7, 22, 51, 0.48);
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
}
@supports (backdrop-filter: blur(1px)) {
  .signout-dialog {
    background: var(--mp-glass-strong);
    border-color: var(--mp-glass-border);
    box-shadow: 0 24px 48px -16px rgba(7, 22, 51, 0.34), inset 0 1px 0 rgba(255, 255, 255, 0.9);
    backdrop-filter: var(--mp-blur);
    -webkit-backdrop-filter: var(--mp-blur);
  }
}
.signout-card {
  padding: 24px;
  display: grid;
  gap: 10px;
}
.signout-card h2 {
  margin: 0;
  font-size: var(--mp-text-heading);
  color: var(--mp-ink);
  letter-spacing: -0.02em;
}
.signout-card p {
  margin: 0;
  font-size: var(--mp-text-body);
  color: var(--mp-muted);
  line-height: 1.5;
}
.signout-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 10px;
}
.signout-actions button {
  min-height: 44px;
  padding: 0 16px;
  border-radius: var(--mp-radius-md);
  font: inherit;
  font-size: var(--mp-text-sm);
  font-weight: 600;
  cursor: pointer;
  transition: background-color 180ms var(--mp-ease), border-color 180ms var(--mp-ease);
}
.signout-cancel {
  border: 1px solid var(--mp-border);
  background: var(--mp-surface);
  color: var(--mp-ink);
}
.signout-cancel:hover {
  background: var(--mp-surface-subtle);
}
.signout-confirm {
  border: 0;
  background: var(--mp-accent);
  color: #ffffff;
}
.signout-confirm:hover:not(:disabled) {
  background: var(--ion-color-primary-shade);
}
.signout-confirm:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
@media (prefers-reduced-motion: reduce) {
  .signout-actions button { transition: none; }
}
</style>
