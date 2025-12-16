import React from 'react';
import { View, Text, Image, TouchableOpacity, Alert } from 'react-native';
import { useAuth } from '../contexts/AuthContext';

type Post = {
  id: string;
  author: string;
  authorPhoto: string;
  content: string;
  image?: string;
  timestamp: string;
  authorId: string;
};

type Props = {
  post: Post;
  onDelete?: (id: string) => void;
  onEdit?: (id: string) => void;
};

export default function PostCard({ post, onDelete, onEdit }: Props) {
  const { user } = useAuth();
  const isAuthor = user?.uid === post.authorId;
  const isAdmin = user?.role === 'admin';

  const handleDelete = () => {
    Alert.alert("Delete Post", "Are you sure?", [
      { text: "Cancel" },
      { text: "Delete", style: "destructive", onPress: () => onDelete?.(post.id) }
    ]);
  };

  return (
    <View style={{
      backgroundColor: 'white',
      borderRadius: 15,
      padding: 16,
      marginVertical: 8,
      marginHorizontal: 16,
      shadowColor: '#000',
      shadowOpacity: 0.08,
      shadowRadius: 10,
      elevation: 3,
    }}>
      {/* Header */}
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
        <Image
          source={{ uri: post.authorPhoto || 'https://via.placeholder.com/40' }}
          style={{ width: 40, height: 40, borderRadius: 20, marginRight: 12 }}
        />
        <View>
          <Text style={{ fontWeight: 'bold', fontSize: 16 }}>{post.author}</Text>
          <Text style={{ color: '#888', fontSize: 12 }}>{post.timestamp}</Text>
        </View>
      </View>

      {/* Content */}
      <Text style={{ fontSize: 15, lineHeight: 22, marginBottom: 12 }}>{post.content}</Text>

      {post.image && (
        <Image
          source={{ uri: post.image }}
          style={{ width: '100%', height: 200, borderRadius: 12, marginVertical: 8 }}
          resizeMode="cover"
        />
      )}

      {/* Admin / Author Actions */}
      {(isAdmin || isAuthor) && (
        <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginTop: 12, gap: 12 }}>
          {isAuthor && (
            <TouchableOpacity onPress={() => onEdit?.(post.id)}>
              <Text style={{ color: '#F4A38B', fontWeight: '600' }}>Edit</Text>
            </TouchableOpacity>
          )}
          {(isAdmin || isAuthor) && (
            <TouchableOpacity onPress={handleDelete}>
              <Text style={{ color: '#D32F2F', fontWeight: '600' }}>Delete</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );
}