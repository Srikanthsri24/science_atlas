/** Shared virtual sample-probe geometry in cm. Displacement is ignored by the
 * frozen liquid models;the complete sensing bulb must remain immersed. */
export const sampleProbe={xCm:1.85,tipCm:.5,topCm:11.1,shaftRadiusCm:.06,bulbRadiusCm:.13}as const;
export const sampleProbeShaft={centreCm:(sampleProbe.topCm+sampleProbe.tipCm)/2,lengthCm:sampleProbe.topCm-sampleProbe.tipCm}as const;
