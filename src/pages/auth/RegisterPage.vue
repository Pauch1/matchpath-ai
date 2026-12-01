<template>
  <auth-shell
    headline="Get technology advice that fits your business."
    blurb="Register your MSME to receive an assessment, ranked technology matches and a step-by-step improvement pathway."
  >
    <h1>Create your account</h1>
    <p class="sub">Register your business and access technology assistance.</p>

    <form novalidate @submit.prevent="handleRegister">
      <label>
        Full name
        <div class="field"><ion-icon :icon="personOutline" /><input v-model="fullName" autocomplete="name" placeholder="Juan Dela Cruz" /></div>
      </label>
      <label>
        Business / organization
        <div class="field"><ion-icon :icon="businessOutline" /><input v-model="organization" autocomplete="organization" placeholder="Business name" /></div>
      </label>
      <label>
        Email address
        <div class="field"><ion-icon :icon="mailOutline" /><input v-model="email" type="email" autocomplete="email" placeholder="you@example.com" /></div>
      </label>
      <div class="password-field"><label for="register-password">Password</label>
        <div class="field">
          <ion-icon :icon="lockClosedOutline" />
          <input id="register-password" v-model="password" :type="showPassword ? 'text' : 'password'" autocomplete="new-password" placeholder="At least 8 characters" />
          <button type="button" class="eye" :aria-label="showPassword ? 'Hide password' : 'Show password'" @click="showPassword = !showPassword">
            <ion-icon :icon="showPassword ? eyeOffOutline : eyeOutline" />
          </button>
        </div>
      </div>
      <label>
        Confirm password
        <div class="field">
          <ion-icon :icon="lockClosedOutline" />
          <input v-model="confirmPassword" :type="showPassword ? 'text' : 'password'" autocomplete="new-password" placeholder="Re-enter password" />
        </div>
      </label>

      <label class="check">
        <input v-model="acceptedTerms" type="checkbox" />
        <span>I agree to the Terms of Service and consent to my business information being used to prepare recommendations and shared with DOST personnel.</span>
      </label>

      <p v-if="errorMessage" class="msg"><ion-icon :icon="alertCircleOutline" /> {{ errorMessage }}</p>

      <ion-button type="submit" expand="block" :disabled="loading">
        {{ loading ? 'Creating account…' : 'Create account' }}
        <ion-icon v-if="!loading" slot="end" :icon="arrowForwardOutline" />
      </ion-button>
    </form>

    <p class="alt">Already registered? <router-link to="/login">Sign in</router-link></p>
  </auth-shell>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { IonButton, IonIcon } from '@ionic/vue';
import {
  personOutline, businessOutline, mailOutline, lockClosedOutline, eyeOutline,
  eyeOffOutline, arrowForwardOutline, alertCircleOutline
} from 'ionicons/icons';

import AuthShell from '@/components/AuthShell.vue';
import { registerUser } from '@/services/authService';

const router = useRouter();
const fullName = ref('');
const organization = ref('');
const email = ref('');
const password = ref('');
const confirmPassword = ref('');
const showPassword = ref(false);
const acceptedTerms = ref(false);
const loading = ref(false);
const errorMessage = ref('');

async function handleRegister() {
  errorMessage.value = '';

  if (!fullName.value.trim() || !organization.value.trim() || !email.value.trim() || !password.value || !confirmPassword.value) {
    errorMessage.value = 'Please complete all required fields.';
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) {
    errorMessage.value = 'Please enter a valid email address.';
    return;
  }
  if (password.value.length < 8) {
    errorMessage.value = 'Password must contain at least 8 characters.';
    return;
  }
  if (password.value !== confirmPassword.value) {
    errorMessage.value = 'Passwords do not match.';
    return;
  }
  if (!acceptedTerms.value) {
    errorMessage.value = 'Please accept the Terms of Service to continue.';
    return;
  }

  loading.value = true;
  try {
    await registerUser({
      fullName: fullName.value,
      organization: organization.value,
      email: email.value,
      password: password.value
    });
    await router.replace('/msme/dashboard');
  } catch (error: any) {
    const code = error?.code;
    if (code === 'auth/email-already-in-use') errorMessage.value = 'This email address is already registered.';
    else if (code === 'auth/weak-password') errorMessage.value = 'Please use a stronger password.';
    else if (code === 'auth/invalid-email') errorMessage.value = 'Please enter a valid email address.';
    else if (code === 'auth/network-request-failed') errorMessage.value = 'Network error. Check your internet connection.';
    else errorMessage.value = error?.message || 'Registration failed. Please try again.';
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
h1 { margin: 0 0 6px; font-size: var(--mp-text-heading); letter-spacing: -0.025em; }
.sub { margin: 0 0 20px; color: var(--mp-muted); font-size: var(--mp-text-body); }
.password-field { display: grid; gap: 6px; min-width: 0; }
form { display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; }
label { display: grid; gap: 6px; font-size: var(--mp-text-sm); font-weight: 600; color: var(--mp-ink); }
.field { display: flex; align-items: center; gap: 8px; border: 1px solid var(--mp-border); border-radius: var(--mp-radius-md); padding: 0 12px; background: rgba(255, 255, 255, 0.82); transition: border-color 160ms var(--mp-ease), background-color 160ms var(--mp-ease); }
.field:focus-within { border-color: var(--mp-accent); background: #ffffff; box-shadow: 0 0 0 3px rgba(var(--ion-color-primary-rgb), .16); }
.field ion-icon { color: var(--mp-muted); font-size: 18px; flex: none; }
.field input { flex: 1; width: 0; border: 0; outline: 0; padding: 12px 0; font: inherit; font-weight: 400; background: transparent; color: var(--mp-ink); min-width: 0; }
.eye { background: none; border: 0; cursor: pointer; display: grid; place-items: center; min-width: 44px; min-height: 44px; margin-inline-end: -8px; padding: 0; }
.check { display: flex; gap: 10px; align-items: flex-start; font-weight: 400; color: var(--mp-muted); font-size: var(--mp-text-sm); line-height: 1.5; }
.check input { margin-top: 3px; accent-color: var(--mp-accent); }
.msg { display: flex; gap: 8px; margin: 0; padding: 10px 12px; border-radius: var(--mp-radius-md); font-size: var(--mp-text-sm); background: var(--mp-danger-bg); color: var(--mp-danger-ink); }
.alt { text-align: center; margin: 20px 0 0; color: var(--mp-muted); font-size: var(--mp-text-sm); }
.alt a { color: var(--mp-accent); font-weight: 600; text-decoration: none; }
@media (prefers-reduced-motion: reduce) {
  .field { transition: none; }
}
</style>
