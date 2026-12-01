<template>
  <auth-shell
    headline="Welcome back."
    blurb="Sign in to continue your assessment, review recommendations, or manage cases."
  >
    <h1>Sign in</h1>
    <p class="sub">Use the email and password you registered with.</p>

    <form novalidate @submit.prevent="handleLogin">
      <label>
        Email address
        <div class="field">
          <ion-icon :icon="mailOutline" />
          <input v-model="email" type="email" autocomplete="email" placeholder="you@example.com" />
        </div>
      </label>

      <div class="password-field"><label for="login-password">Password</label>
        <div class="field">
          <ion-icon :icon="lockClosedOutline" />
          <input id="login-password"
            v-model="password"
            :type="showPassword ? 'text' : 'password'"
            autocomplete="current-password"
            placeholder="Your password"
          />
          <button type="button" class="eye" :aria-label="showPassword ? 'Hide password' : 'Show password'" @click="showPassword = !showPassword">
            <ion-icon :icon="showPassword ? eyeOffOutline : eyeOutline" />
          </button>
        </div>
      </div>

      <button type="button" class="link" @click="forgotPassword">Forgot password?</button>

      <p v-if="errorMessage" class="msg error" role="alert"><ion-icon :icon="alertCircleOutline" /> {{ errorMessage }}</p>
      <p v-if="infoMessage" class="msg info" role="status"><ion-icon :icon="checkmarkCircleOutline" /> {{ infoMessage }}</p>

      <ion-button type="submit" expand="block" :disabled="loading">
        {{ loading ? 'Signing in…' : 'Sign in' }}
        <ion-icon v-if="!loading" slot="end" :icon="arrowForwardOutline" />
      </ion-button>
    </form>

    <p class="alt">New MSME? <router-link to="/register">Create an account</router-link></p>
  </auth-shell>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { IonButton, IonIcon } from '@ionic/vue';
import {
  mailOutline, lockClosedOutline, eyeOutline, eyeOffOutline,
  checkmarkCircleOutline, arrowForwardOutline, alertCircleOutline
} from 'ionicons/icons';

import AuthShell from '@/components/AuthShell.vue';
import { loginUser, resetPassword } from '@/services/authService';
import { DASHBOARD_ROUTES } from '@/types/auth';

const router = useRouter();
const email = ref('');
const password = ref('');
const showPassword = ref(false);
const loading = ref(false);
const errorMessage = ref('');
const infoMessage = ref('');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function handleLogin() {
  errorMessage.value = '';
  infoMessage.value = '';

  if (!email.value.trim() || !password.value) {
    errorMessage.value = 'Please enter your email and password.';
    return;
  }
  if (!EMAIL_RE.test(email.value.trim())) {
    errorMessage.value = 'Please enter a valid email address.';
    return;
  }

  loading.value = true;
  try {
    const profile = await loginUser(email.value, password.value);
    await router.replace(DASHBOARD_ROUTES[profile.role]);
  } catch (error: any) {
    const code = error?.code;
    if (['auth/invalid-credential', 'auth/user-not-found', 'auth/wrong-password'].includes(code)) {
      errorMessage.value = 'Invalid email or password.';
    } else if (code === 'auth/too-many-requests') {
      errorMessage.value = 'Too many attempts. Please try again later.';
    } else if (code === 'auth/network-request-failed') {
      errorMessage.value = 'Network error. Check your internet connection.';
    } else {
      errorMessage.value = error?.message || 'Unable to sign in. Please try again.';
    }
  } finally {
    loading.value = false;
  }
}

async function forgotPassword() {
  errorMessage.value = '';
  infoMessage.value = '';
  if (!EMAIL_RE.test(email.value.trim())) {
    errorMessage.value = 'Enter your email address first.';
    return;
  }
  try {
    await resetPassword(email.value);
  } catch {
    /* Deliberately ignored so the message cannot reveal which emails exist. */
  }
  infoMessage.value = 'If an account matches this email, contact your local administrator to reset the password.';
}
</script>

<style scoped>
h1 { margin: 0 0 6px; font-size: var(--mp-text-heading); letter-spacing: -0.025em; }
.sub { margin: 0 0 22px; color: var(--mp-muted); font-size: var(--mp-text-body); }
.password-field { display: grid; gap: 6px; min-width: 0; }
form { display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; }
label { display: grid; gap: 6px; font-size: var(--mp-text-sm); font-weight: 600; color: var(--mp-ink); }
.field { display: flex; align-items: center; gap: 8px; border: 1px solid var(--mp-border); border-radius: var(--mp-radius-md); padding: 0 12px; background: rgba(255, 255, 255, 0.82); transition: border-color 160ms var(--mp-ease), background-color 160ms var(--mp-ease); }
.field:focus-within { border-color: var(--mp-accent); background: #ffffff; box-shadow: 0 0 0 3px rgba(var(--ion-color-primary-rgb), .16); }
.field ion-icon { color: var(--mp-muted); font-size: 18px; flex: none; }
.field input { flex: 1; width: 0; border: 0; outline: 0; padding: 12px 0; font: inherit; font-weight: 400; background: transparent; color: var(--mp-ink); min-width: 0; }
.eye { background: none; border: 0; cursor: pointer; display: grid; place-items: center; min-width: 44px; min-height: 44px; margin-inline-end: -8px; padding: 0; }
.link { background: none; border: 0; color: var(--mp-accent); cursor: pointer; text-align: right; min-height: 44px; padding: 0 4px; font: inherit; font-size: var(--mp-text-sm); font-weight: 600; justify-self: end; }
.msg { display: flex; gap: 8px; align-items: flex-start; margin: 0; padding: 10px 12px; border-radius: var(--mp-radius-md); font-size: var(--mp-text-sm); }
.msg.error { background: var(--mp-danger-bg); color: var(--mp-danger-ink); }
.msg.info { background: var(--mp-ok-bg); color: var(--mp-ok-ink); }
.alt { text-align: center; margin: 20px 0 0; color: var(--mp-muted); font-size: var(--mp-text-sm); }
.alt a { color: var(--mp-accent); font-weight: 600; text-decoration: none; }
@media (prefers-reduced-motion: reduce) {
  .field { transition: none; }
}
</style>
