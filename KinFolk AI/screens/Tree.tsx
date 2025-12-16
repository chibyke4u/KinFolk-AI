// screens/Tree.tsx — Interactive Family Tree with Real Gemini AI Suggestions
import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  Dimensions,
  TouchableOpacity,
  Alert,
  Image,
  ActivityIndicator,
} from 'react-native';
import { PanGestureHandler, PinchGestureHandler, State } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedGestureHandler,
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  runOnJS,
} from 'react-native-reanimated';
import { useFamily } from '../contexts/FamilyContext';
import { useAuth } from '../contexts/AuthContext';
import RoleGate from '../components/RoleGate';
import { geminiModel } from '../firebase'; // ← Real Gemini model

const { width, height } = Dimensions.get('window');

export default function Tree() {
  const { familyTree, addPerson } = useFamily();
  const { user } = useAuth();

  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const scale = useSharedValue(1);
  const [isAdding, setIsAdding] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);

  const panHandler = useAnimatedGestureHandler({
    onStart: (_, ctx: any) => {
      ctx.startX = translateX.value;
      ctx.startY = translateY.value;
    },
    onActive: (event, ctx: any) => {
      translateX.value = ctx.startX + event.translationX;
      translateY.value = ctx.startY + event.translationY;
    },
  });

  const pinchHandler = useAnimatedGestureHandler({
    onActive: (event) => {
      scale.value = event.scale;
    },
    onEnd: () => {
      scale.value = withSpring(1);
    },
  });

  // REAL AI Suggestions with Gemini
  const suggestConnection = async (newName: string) => {
    setAiLoading(true);
    try {
      const knownPeople = familyTree
        .map(p => `${p.name} (born ${p.birthYear || 'unknown'})`)
        .join(', ') || 'no known family members';

      const prompt = `
        This is a family tree app. 
        Current family members: ${knownPeople}
        
        A new person named "${newName}" is being added.
        
        Suggest possible relationships:
        - Could this be a child, parent, sibling, or spouse of someone?
        - Give reasons based on name similarity or gaps in the tree
        - Suggest next steps for connecting them
        
        Respond in a warm, helpful family tone.
      `;

      const response = await geminiModel.generateContent(prompt);
      const aiText = response.response.text();

      Alert.alert('AI Relationship Suggestion 🌳', aiText, [{ text: 'Close' }]);
    } catch (error) {
      console.error('AI suggestion failed:', error);
      Alert.alert('AI Suggestion', 'Could not get suggestion right now. Try again later.');
    } finally {
      setAiLoading(false);
    }
  };

  const longPressHandler = useAnimatedGestureHandler({
    onStart: () => {
      if (user?.role === 'admin') {
        runOnJS(setIsAdding)(true);
      }
    },
    onEnd: (event) => {
      if (isAdding && user?.role === 'admin') {
        runOnJS(setIsAdding)(false);

        Alert.prompt(
          'Add Relative',
          'Enter their name',
          async (name) => {
            if (name && name.trim()) {
              await addPerson({
                name: name.trim(),
                photo: 'https://via.placeholder.com/80',
                birthYear: 'Unknown',
                parents: [],
                children: [],
                spouse: null,
              });

              // Trigger AI suggestion
              runOnJS(suggestConnection)(name.trim());
            }
          },
          'plain-text',
          '',
          'default'
        );
      }
    },
  });

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: scale.value },
    ],
  }));

  return (
    <View style={{ flex: 1, backgroundColor: '#F8F1E9' }}>
      {/* Header */}
      <View style={{
        padding: 20,
        backgroundColor: '#0A3D2E',
        borderBottomLeftRadius: 20,
        borderBottomRightRadius: 20,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}>
        <Text style={{ fontSize: 24, fontWeight: 'bold', color: 'white' }}>
          Family Tree
        </Text>
        <RoleGate>
          <Text style={{ color: '#F4A38B', fontWeight: 'bold' }}>
            Long-press to add relative
          </Text>
        </RoleGate>
      </View>

      {/* AI Loading Overlay */}
      {aiLoading && (
        <View style={{
          position: 'absolute',
          top: 100,
          left: 20,
          right: 20,
          backgroundColor: 'rgba(0,0,0,0.8)',
          padding: 20,
          borderRadius: 16,
          alignItems: 'center',
          zIndex: 10,
        }}>
          <ActivityIndicator size="large" color="#F4A38B" />
          <Text style={{ color: 'white', marginTop: 12, fontSize: 16 }}>
            AI is thinking about connections...
          </Text>
        </View>
      )}

      {/* Interactive Canvas */}
      <PanGestureHandler onGestureEvent={panHandler}>
        <Animated.View style={{ flex: 1 }}>
          <PinchGestureHandler onGestureEvent={pinchHandler}>
            <Animated.View style={{ flex: 1 }}>
              <PanGestureHandler onGestureEvent={longPressHandler} minPointers={1} maxPointers={1}>
                <Animated.View style={[animatedStyle, { flex: 1, justifyContent: 'center', alignItems: 'center' }]}>
                  {/* Render Family Members */}
                  {familyTree.map((person) => (
                    <TouchableOpacity
                      key={person.id}
                      style={{
                        position: 'absolute',
                        left: person.x || width / 2 - 50,
                        top: person.y || height / 2 - 50,
                        alignItems: 'center',
                      }}
                      onPress={() => Alert.alert(person.name, 'Profile coming soon!')}
                    >
                      <Image
                        source={{ uri: person.photo || 'https://via.placeholder.com/80' }}
                        style={{
                          width: 80,
                          height: 80,
                          borderRadius: 40,
                          borderWidth: 4,
                          borderColor: '#F4A38B',
                        }}
                      />
                      <Text style={{ marginTop: 8, fontWeight: 'bold', color: '#0A3D2E' }}>
                        {person.name}
                      </Text>
                      {person.birthYear && (
                        <Text style={{ fontSize: 12, color: '#666' }}>
                          {person.birthYear}
                        </Text>
                      )}
                    </TouchableOpacity>
                  ))}

                  {/* Adding Indicator */}
                  {isAdding && (
                    <View style={{
                      position: 'absolute',
                      width: 100,
                      height: 100,
                      borderRadius: 50,
                      backgroundColor: 'rgba(244, 163, 139, 0.3)',
                      borderWidth: 3,
                      borderColor: '#F4A38B',
                      borderStyle: 'dashed',
                    }} />
                  )}
                </Animated.View>
              </PanGestureHandler>
            </Animated.View>
          </PinchGestureHandler>
        </Animated.View>
      </PanGestureHandler>

      {/* Legend */}
      <View style={{
        position: 'absolute',
        bottom: 20,
        left: 20,
        backgroundColor: 'rgba(255,255,255,0.9)',
        padding: 12,
        borderRadius: 12,
      }}>
        <Text style={{ fontSize: 12, color: '#666' }}>
          Pinch to zoom • Drag to pan
        </Text>
        <RoleGate>
          <Text style={{ fontSize: 12, color: '#F4A38B', fontWeight: 'bold' }}>
            Long-press to add + AI suggestion
          </Text>
        </RoleGate>
      </View>
    </View>
  );
}