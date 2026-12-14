import React, { useEffect } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { CANVAS_W, clampTransform, previewToCanvas, previewTransform, type ImageTransform } from '../lib/imageTransform';

/**
 * The photo inside the print box (12 × 16 in, drawn boxWidth wide). Drag to move, pinch to resize,
 * twist with two fingers to rotate. The gestures are caught on the WHOLE preview panel (this fills
 * its parent), not just the print box. The maths is unchanged: a finger moving N pixels moves the
 * photo N preview pixels, and the preview's pixels per print unit is the same everywhere. Every frame is clamped so the whole photo stays inside the
 * print area, exactly as it will print. Changes from outside (rotate button, reset) animate, and
 * withTiming follows the system reduce-motion setting (instant when it is on).
 */
export function PhotoEditor({
  uri,
  width,
  height,
  boxWidth,
  boxHeight,
  teeSize,
  printLeft,
  printTop,
  transform,
  editable,
  onChange,
  onEditing,
}: {
  uri: string;
  width: number;
  height: number;
  boxWidth: number;
  boxHeight: number;
  /** Side of the square the tee is drawn in, centered in the panel. */
  teeSize: number;
  /** Where the print box sits inside that square. */
  printLeft: number;
  printTop: number;
  transform: ImageTransform;
  editable: boolean;
  onChange?: (next: ImageTransform) => void;
  onEditing?: (editing: boolean) => void;
}) {
  const unitPx = boxWidth / CANVAS_W;
  const scale = useSharedValue(transform.scale);
  const rotation = useSharedValue(transform.rotation);
  const x = useSharedValue(transform.x);
  const y = useSharedValue(transform.y);
  const start = useSharedValue({ scale: transform.scale, rotation: transform.rotation, x: transform.x, y: transform.y });
  const active = useSharedValue(0);
  const lastSent = useSharedValue(0);

  // Follow the screen's value (rotate button, reset, restored draft), but never fight a live gesture.
  useEffect(() => {
    if (active.value > 0) return;
    const timing = { duration: 220 };
    scale.value = withTiming(transform.scale, timing);
    rotation.value = withTiming(transform.rotation, timing);
    x.value = withTiming(transform.x, timing);
    y.value = withTiming(transform.y, timing);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [transform.scale, transform.rotation, transform.x, transform.y]);

  const report = (final: boolean) => {
    'worklet';
    if (!onChange) return;
    const now = Date.now();
    // Live note while moving: about 8 updates a second. The last one is always sent.
    if (!final && now - lastSent.value < 120) return;
    lastSent.value = now;
    runOnJS(onChange)({ scale: scale.value, rotation: rotation.value, x: x.value, y: y.value });
  };

  const apply = (next: ImageTransform) => {
    'worklet';
    const c = clampTransform(next, width, height);
    scale.value = c.scale;
    rotation.value = c.rotation;
    x.value = c.x;
    y.value = c.y;
    report(false);
  };

  const snapshot = () => {
    'worklet';
    start.value = { scale: scale.value, rotation: rotation.value, x: x.value, y: y.value };
  };

  const pan = Gesture.Pan()
    .enabled(editable)
    .averageTouches(true)
    .minDistance(2)
    .onBegin(() => {
      active.value = 1;
      if (onEditing) runOnJS(onEditing)(true);
    })
    .onStart(() => {
      snapshot();
    })
    .onUpdate((e) => {
      apply({ scale: scale.value, rotation: rotation.value, x: start.value.x + previewToCanvas(e.translationX, unitPx), y: start.value.y + previewToCanvas(e.translationY, unitPx) });
    })
    .onFinalize(() => {
      active.value = 0;
      report(true);
      if (onEditing) runOnJS(onEditing)(false);
    });

  const pinch = Gesture.Pinch()
    .enabled(editable)
    .onStart(() => {
      start.value = { ...start.value, scale: scale.value };
    })
    .onUpdate((e) => {
      apply({ scale: start.value.scale * e.scale, rotation: rotation.value, x: x.value, y: y.value });
    })
    .onEnd(() => report(true));

  const rotate = Gesture.Rotation()
    .enabled(editable)
    .onStart(() => {
      start.value = { ...start.value, rotation: rotation.value };
    })
    .onUpdate((e) => {
      apply({ scale: scale.value, rotation: start.value.rotation + (e.rotation * 180) / Math.PI, x: x.value, y: y.value });
    })
    .onEnd(() => report(true));

  const gesture = Gesture.Simultaneous(pan, pinch, rotate);

  const photoStyle = useAnimatedStyle(() => ({
    transform: previewTransform({ scale: scale.value, rotation: rotation.value, x: x.value, y: y.value }, unitPx),
  }));

  const baseW = width * unitPx;
  const baseH = height * unitPx;
  return (
    <GestureDetector gesture={gesture}>
      <View style={styles.area} collapsable={false}>
        <View style={{ width: teeSize, height: teeSize }} pointerEvents="none">
          <View style={[styles.box, { left: printLeft, top: printTop, width: boxWidth, height: boxHeight }]}>
            {editable ? <View style={[StyleSheet.absoluteFill, styles.outline]} /> : null}
            <Animated.View
              style={[{ position: 'absolute', left: (boxWidth - baseW) / 2, top: (boxHeight - baseH) / 2, width: baseW, height: baseH }, photoStyle]}
            >
              <Image source={{ uri }} style={styles.fill} resizeMode="stretch" />
            </Animated.View>
          </View>
        </View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  area: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  box: { position: 'absolute', overflow: 'visible' },
  outline: { borderWidth: 1, borderStyle: 'dashed', borderColor: 'rgba(128,128,128,0.55)', borderRadius: 2 },
  fill: { width: '100%', height: '100%' },
});
