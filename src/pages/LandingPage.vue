
<template>
  <ion-page>
    <!-- Navigation -->
    <ion-header class="ion-no-border">
      <ion-toolbar class="main-toolbar">
        <div class="nav-container">
          <div class="brand">
            <div class="brand-icon">TA</div>
            <div>
              <h2>DOST TechAssist AI</h2>
              <span>Technology Assistance Platform</span>
            </div>
          </div>

          <div class="desktop-nav">
            <a href="#home">Home</a>
            <a href="#features">Features</a>
            <a href="#about">About</a>
            <ion-button router-link="/login" class="login-btn">
              Sign In
            </ion-button>
          </div>

          <ion-button
            fill="clear"
            class="mobile-menu"
            @click="menuOpen = !menuOpen"
          >
            <ion-icon :icon="menuOutline" />
          </ion-button>
        </div>
      </ion-toolbar>

      <div v-if="menuOpen" class="mobile-nav">
        <a href="#home" @click="menuOpen = false">Home</a>
        <a href="#features" @click="menuOpen = false">Features</a>
        <a href="#about" @click="menuOpen = false">About</a>
        <ion-button router-link="/login" expand="block">
          Sign In
        </ion-button>
      </div>
    </ion-header>

    <ion-content :fullscreen="true">
      <!-- Hero -->
      <section id="home" class="hero">
        <div class="hero-container">
          <div class="hero-content">
            <div class="eyebrow">
              <span class="status-dot"></span>
              AI-POWERED MSME ASSISTANCE
            </div>

            <h1>
              Empowering MSMEs Through
              <span>Intelligent Technology</span>
              Matching.
            </h1>

            <p class="hero-description">
              Discover the right technologies, technical experts,
              and government support programs to help your
              business grow and innovate.
            </p>

            <div class="hero-actions">
              <ion-button
                router-link="/register"
                class="primary-btn"
                size="large"
              >
                Get Started
                <ion-icon slot="end" :icon="arrowForwardOutline" />
              </ion-button>

              <ion-button
                fill="outline"
                color="primary"
                href="#features"
                size="large"
                class="secondary-btn"
              >
                Explore Features
              </ion-button>
            </div>

            <div class="hero-note">
              <ion-icon :icon="shieldCheckmarkOutline" />
              Supporting smarter and evidence-based business decisions
            </div>
          </div>

          <!-- Hero illustration -->
          <div class="hero-visual">
            <div class="visual-card">
              <div class="visual-header">
                <div>
                  <span class="small-label">TECHNOLOGY ASSISTANCE</span>
                  <h3>MSME Analysis</h3>
                </div>
                <div class="ai-badge">AI Powered</div>
              </div>

              <div class="analysis-icon">
                <ion-icon :icon="analyticsOutline" />
              </div>

              <div class="analysis-line">
                <div>
                  <span>Business Assessment</span>
                  <strong>Completed</strong>
                </div>
                <ion-icon :icon="checkmarkCircle" color="success" />
              </div>

              <div class="analysis-line">
                <div>
                  <span>Technology Matching</span>
                  <strong>Ready</strong>
                </div>
                <ion-icon :icon="checkmarkCircle" color="success" />
              </div>

              <div class="analysis-line">
                <div>
                  <span>Expert Recommendations</span>
                  <strong>Available</strong>
                </div>
                <ion-icon :icon="checkmarkCircle" color="success" />
              </div>

              <div class="recommendation">
                <span>YOUR NEXT STEP</span>
                <h4>Discover suitable technologies</h4>
                <p>Find solutions based on your business needs.</p>
              </div>
            </div>

            <div class="floating-tag tag-one">
              <ion-icon :icon="bulbOutline" />
              Smart Recommendations
            </div>

            <div class="floating-tag tag-two">
              <ion-icon :icon="businessOutline" />
              MSME Development
            </div>
          </div>
        </div>
      </section>

      <!-- Introduction -->
      <section id="about" class="intro-section">
        <div class="section-container intro-content">
          <div class="section-label">ABOUT THE PLATFORM</div>
          <h2>Connecting Business Needs with the Right Solutions</h2>
          <p>
            DOST TechAssist AI is a web-based decision-support platform
            designed to help DOST personnel assess MSME needs and
            identify suitable technologies, experts, and institutional
            support programs.
          </p>
        </div>
      </section>

      <!-- Features -->
      <section id="features" class="features-section">
        <div class="section-container">
          <div class="section-heading">
            <div class="section-label">OUR CAPABILITIES</div>
            <h2>Everything Your Business Needs to Move Forward</h2>
            <p>
              Intelligent tools that support assessment,
              technology discovery, and business development.
            </p>
          </div>

          <div class="feature-grid">
            <div class="feature-card">
              <div class="feature-icon">
                <ion-icon :icon="clipboardOutline" />
              </div>
              <h3>MSME Needs Assessment</h3>
              <p>
                Identify business challenges, operational gaps,
                and technological requirements.
              </p>
            </div>

            <div class="feature-card">
              <div class="feature-icon">
                <ion-icon :icon="sparklesOutline" />
              </div>
              <h3>AI Technical Assistant</h3>
              <p>
                Get knowledge-grounded assistance from approved
                technical documents and references.
              </p>
            </div>

            <div class="feature-card">
              <div class="feature-icon">
                <ion-icon :icon="hardwareChipOutline" />
              </div>
              <h3>Technology Matching</h3>
              <p>
                Discover technologies suited to your industry,
                business needs, and available resources.
              </p>
            </div>

            <div class="feature-card">
              <div class="feature-icon">
                <ion-icon :icon="calculatorOutline" />
              </div>
              <h3>Feasibility Screening</h3>
              <p>
                Review indicative costs, equipment, skills,
                maintenance, and potential benefits.
              </p>
            </div>

            <div class="feature-card">
              <div class="feature-icon">
                <ion-icon :icon="trendingUpOutline" />
              </div>
              <h3>Development Pathway</h3>
              <p>
                Create prioritized improvement steps and
                milestones for business development.
              </p>
            </div>

            <div class="feature-card">
              <div class="feature-icon">
                <ion-icon :icon="peopleOutline" />
              </div>
              <h3>Expert Linkages</h3>
              <p>
                Connect with relevant technical experts,
                institutions, and support programs.
              </p>
            </div>
          </div>
        </div>
      </section>

      <!-- CTA -->
      <section class="cta-section">
        <div class="cta-container">
          <div>
            <div class="section-label light-label">
              START YOUR JOURNEY
            </div>
            <h2>Make Better Technology Decisions for Your Business.</h2>
            <p>
              Access intelligent assessment and technology
              recommendations through DOST TechAssist AI.
            </p>
          </div>

          <ion-button
            router-link="/register"
            class="cta-button"
            size="large"
          >
            Get Started
            <ion-icon slot="end" :icon="arrowForwardOutline" />
          </ion-button>
        </div>
      </section>

      <!-- Footer -->
      <footer class="footer">
        <div class="footer-container">
          <div class="brand footer-brand">
            <div class="brand-icon">TA</div>
            <div>
              <h2>DOST TechAssist AI</h2>
              <span>Technology Assistance Platform</span>
            </div>
          </div>

          <p>
            AI-powered support for smarter MSME development.
          </p>

          <div class="footer-bottom">
            © 2026 DOST TechAssist AI. Team Mix N' Match.
          </div>
        </div>
      </footer>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref } from 'vue';

import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonContent,
  IonButton,
  IonIcon
} from '@ionic/vue';

import {
  menuOutline,
  arrowForwardOutline,
  shieldCheckmarkOutline,
  analyticsOutline,
  checkmarkCircle,
  bulbOutline,
  businessOutline,
  clipboardOutline,
  sparklesOutline,
  hardwareChipOutline,
  calculatorOutline,
  trendingUpOutline,
  peopleOutline
} from 'ionicons/icons';

const menuOpen = ref(false);
</script>

<style scoped>
.main-toolbar {
  --background: #ffffff;
  --min-height: 82px;
}

.nav-container,
.footer-container,
.section-container {
  width: min(1160px, 92%);
  margin: auto;
}

.nav-container {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 82px;
}

.brand {
  display: flex;
  align-items: center;
  gap: 12px;
}

.brand-icon {
  width: 44px;
  height: 44px;
  background: #102a43;
  color: white;
  border-radius: 12px;
  display: grid;
  place-items: center;
  font-weight: 800;
  font-size: 15px;
}

.brand h2 {
  margin: 0;
  font-size: 17px;
  color: #102a43;
  font-weight: 800;
}

.brand span {
  color: #718096;
  font-size: 10px;
}

.desktop-nav {
  display: flex;
  align-items: center;
  gap: 32px;
}

.desktop-nav a,
.mobile-nav a {
  color: #40566c;
  font-size: 14px;
  font-weight: 600;
  text-decoration: none;
}

.login-btn {
  --background: #102a43;
  --border-radius: 9px;
  font-weight: 600;
}

.mobile-menu,
.mobile-nav {
  display: none;
}

.hero {
  background: linear-gradient(120deg, #f1f7fc, #ffffff 75%);
  padding: 95px 0;
  overflow: hidden;
}

.hero-container {
  width: min(1160px, 92%);
  margin: auto;
  display: grid;
  grid-template-columns: 1.1fr 0.9fr;
  gap: 65px;
  align-items: center;
}

.eyebrow,
.section-label {
  color: #1769aa;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 1.5px;
}

.eyebrow {
  display: flex;
  align-items: center;
  gap: 9px;
  margin-bottom: 25px;
}

.status-dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: #22a06b;
}

.hero h1 {
  color: #102a43;
  font-size: clamp(36px, 5vw, 58px);
  line-height: 1.13;
  font-weight: 850;
  margin: 0;
  letter-spacing: -1.8px;
}

.hero h1 span {
  color: #1769aa;
}

.hero-description {
  color: #62778b;
  font-size: 16px;
  line-height: 1.8;
  max-width: 540px;
  margin: 25px 0;
}

.hero-actions {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}

.primary-btn {
  --background: #1769aa;
  --border-radius: 10px;
  --box-shadow: none;
  font-weight: 700;
}

.secondary-btn {
  --border-radius: 10px;
  --border-color: #b7cce0;
  font-weight: 700;
}

.hero-note {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #718096;
  font-size: 11px;
  margin-top: 28px;
}

.hero-note ion-icon {
  color: #1769aa;
  font-size: 17px;
}

.hero-visual {
  position: relative;
  padding: 25px;
}

.visual-card {
  background: white;
  border: 1px solid #e4edf5;
  border-radius: 20px;
  padding: 27px;
  box-shadow: 0 20px 60px rgba(16, 42, 67, 0.10);
}

.visual-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.small-label {
  color: #8294a6;
  font-size: 9px;
  letter-spacing: 1px;
}

.visual-header h3 {
  color: #102a43;
  margin: 7px 0;
  font-size: 20px;
}

.ai-badge {
  background: #e8f3fc;
  color: #1769aa;
  padding: 8px 12px;
  border-radius: 20px;
  font-size: 10px;
  font-weight: 700;
}

.analysis-icon {
  background: #eaf4fc;
  height: 105px;
  margin: 22px 0;
  border-radius: 13px;
  display: grid;
  place-items: center;
}

.analysis-icon ion-icon {
  color: #1769aa;
  font-size: 58px;
}

.analysis-line {
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid #edf1f5;
  padding: 14px 0;
}

.analysis-line div {
  display: grid;
  gap: 5px;
}

.analysis-line span {
  color: #718096;
  font-size: 11px;
}

.analysis-line strong {
  color: #102a43;
  font-size: 13px;
}

.analysis-line ion-icon {
  font-size: 20px;
}

.recommendation {
  background: #f0f7fd;
  border-radius: 12px;
  padding: 16px;
  margin-top: 20px;
}

.recommendation span {
  color: #1769aa;
  font-size: 9px;
  font-weight: 800;
  letter-spacing: 1px;
}

.recommendation h4 {
  color: #102a43;
  font-size: 14px;
  margin: 8px 0;
}

.recommendation p {
  color: #718096;
  font-size: 11px;
  margin: 0;
}

.floating-tag {
  position: absolute;
  background: white;
  padding: 12px 15px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  gap: 8px;
  box-shadow: 0 8px 25px rgba(16,42,67,.12);
  color: #102a43;
  font-size: 10px;
  font-weight: 700;
}

.floating-tag ion-icon {
  color: #1769aa;
  font-size: 19px;
}

.tag-one {
  top: 5px;
  right: -10px;
}

.tag-two {
  bottom: 5px;
  left: -10px;
}

.intro-section {
  padding: 90px 0;
  text-align: center;
}

.intro-content {
  max-width: 760px;
}

.intro-content h2,
.section-heading h2 {
  color: #102a43;
  font-size: clamp(26px, 4vw, 38px);
  line-height: 1.25;
  margin: 17px 0;
}

.intro-content p,
.section-heading p {
  color: #718096;
  font-size: 15px;
  line-height: 1.8;
}

.features-section {
  background: #f5f8fb;
  padding: 85px 0 100px;
}

.section-heading {
  text-align: center;
  max-width: 680px;
  margin: 0 auto 45px;
}

.feature-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 20px;
}

.feature-card {
  background: white;
  padding: 28px;
  border: 1px solid #e8eef4;
  border-radius: 15px;
  transition: .2s;
}

.feature-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 12px 30px rgba(16,42,67,.07);
}

.feature-icon {
  background: #eaf4fc;
  color: #1769aa;
  width: 49px;
  height: 49px;
  border-radius: 12px;
  display: grid;
  place-items: center;
}

.feature-icon ion-icon {
  font-size: 25px;
}

.feature-card h3 {
  color: #102a43;
  font-size: 16px;
  margin: 22px 0 10px;
}

.feature-card p {
  color: #718096;
  font-size: 13px;
  line-height: 1.8;
  margin: 0;
}

.cta-section {
  background: #102a43;
  padding: 70px 0;
}

.cta-container {
  width: min(1160px, 92%);
  margin: auto;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 35px;
}

.cta-container h2 {
  color: white;
  font-size: clamp(25px, 4vw, 36px);
  max-width: 650px;
  line-height: 1.3;
}

.cta-container p {
  color: #c0d0df;
  line-height: 1.7;
  font-size: 14px;
  max-width: 600px;
}

.light-label {
  color: #80bce9;
}

.cta-button {
  --background: white;
  --color: #102a43;
  --border-radius: 10px;
  font-weight: 800;
  flex-shrink: 0;
}

.footer {
  background: #ffffff;
  padding: 40px 0 20px;
}

.footer-brand {
  margin-bottom: 15px;
}

.footer-container > p {
  color: #718096;
  font-size: 12px;
}

.footer-bottom {
  border-top: 1px solid #e8eef4;
  padding-top: 20px;
  margin-top: 30px;
  color: #8797a7;
  font-size: 11px;
}

@media (max-width: 850px) {
  .hero-container {
    grid-template-columns: 1fr;
    gap: 40px;
  }

  .hero-content {
    text-align: center;
  }

  .eyebrow,
  .hero-actions,
  .hero-note {
    justify-content: center;
  }

  .hero-description {
    margin-left: auto;
    margin-right: auto;
  }

  .hero-visual {
    width: min(100%, 530px);
    margin: auto;
  }

  .feature-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 600px) {
  .desktop-nav {
    display: none;
  }

  .mobile-menu {
    display: block;
    color: #102a43;
  }

  .mobile-nav {
    display: grid;
    gap: 18px;
    padding: 20px 5%;
    background: white;
    border-top: 1px solid #edf1f5;
  }

  .hero {
    padding: 65px 0;
  }

  .hero h1 {
    font-size: 37px;
  }

  .hero-visual {
    padding: 15px 5px;
  }

  .visual-card {
    padding: 20px;
  }

  .tag-one {
    right: -3px;
  }

  .tag-two {
    left: -3px;
  }

  .feature-grid {
    grid-template-columns: 1fr;
  }

  .cta-container {
    flex-direction: column;
    align-items: flex-start;
  }

  .intro-section,
  .features-section {
    padding: 65px 0;
  }
}
</style>
