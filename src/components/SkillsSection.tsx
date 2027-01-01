import { motion } from 'framer-motion';
import TrueFocus from './TrueFocus';
import SkillsMarquee from './SkillsMarquee';

export default function SkillsSection() {
  return (
    <section id="skills" className="section skills-section-clean" style={{ position: 'relative', overflow: 'hidden' }}>
      <div className="container">
        <div className="skills-showcase-head">
          <motion.p
            className="skills-showcase-kicker"
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.5 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          >
            What I build with
          </motion.p>

          <motion.div
            style={{ width: '100%' }}
            initial={{ opacity: 0, y: 28 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.35 }}
            transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1], delay: 0.08 }}
          >
            <TrueFocus
              sentence="Technical Skills"
              manualMode={false}
              focusStyle="brackets"
              easing="smooth"
              order="sequential"
              blurAmount={3.5}
              focusScale={1.03}
              unfocusedOpacity={0.32}
              borderColor="#12452f"
              highlightColor="#12452f"
              cornerSize={20}
              borderWidth={3}
              animationDuration={0.7}
              pauseBetweenAnimations={1.6}
            />
          </motion.div>
        </div>

        <SkillsMarquee />
      </div>
    </section>
  );
}
