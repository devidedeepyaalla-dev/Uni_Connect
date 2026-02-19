import { useEffect, useState } from 'react';
import { UserPlus, UserCheck, UserX, Search } from 'lucide-react';
import { supabase, Profile } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

export default function Friends() {
  const [activeTab, setActiveTab] = useState<'all' | 'friends' | 'requests'>('all');
  const [users, setUsers] = useState<Profile[]>([]);
  const [friends, setFriends] = useState<Profile[]>([]);
  const [requests, setRequests] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    loadData();
  }, [user, activeTab]);

  const loadData = async () => {
    if (!user) return;

    setLoading(true);
    try {
      if (activeTab === 'all') {
        const { data: allUsers, error } = await supabase
          .from('profiles')
          .select('*')
          .neq('id', user.id);

        if (error) throw error;

        const { data: friendshipsData } = await supabase
          .from('friendships')
          .select('*')
          .or(`requester_id.eq.${user.id},receiver_id.eq.${user.id}`);

        const friendIds = new Set(
          (friendshipsData || []).map((f) =>
            f.requester_id === user.id ? f.receiver_id : f.requester_id
          )
        );

        const usersWithStatus = (allUsers || []).map((u) => ({
          ...u,
          isFriend: friendIds.has(u.id),
        }));

        setUsers(usersWithStatus);
      } else if (activeTab === 'friends') {
        const { data: friendshipsData, error } = await supabase
          .from('friendships')
          .select('*, requester:profiles!friendships_requester_id_fkey(*), receiver:profiles!friendships_receiver_id_fkey(*)')
          .or(`requester_id.eq.${user.id},receiver_id.eq.${user.id}`)
          .eq('status', 'accepted');

        if (error) throw error;

        const friendsList = (friendshipsData || []).map((f) =>
          f.requester_id === user.id ? f.receiver : f.requester
        );

        setFriends(friendsList);
      } else if (activeTab === 'requests') {
        const { data: requestsData, error } = await supabase
          .from('friendships')
          .select('*, requester:profiles!friendships_requester_id_fkey(*)')
          .eq('receiver_id', user.id)
          .eq('status', 'pending');

        if (error) throw error;
        setRequests(requestsData || []);
      }
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const sendFriendRequest = async (receiverId: string) => {
    if (!user) return;

    try {
      const { error } = await supabase
        .from('friendships')
        .insert({
          requester_id: user.id,
          receiver_id: receiverId,
          status: 'pending',
        });

      if (error) throw error;
      loadData();
    } catch (error) {
      console.error('Error sending friend request:', error);
    }
  };

  const handleFriendRequest = async (friendshipId: string, action: 'accepted' | 'rejected') => {
    try {
      const { error } = await supabase
        .from('friendships')
        .update({ status: action, updated_at: new Date().toISOString() })
        .eq('id', friendshipId);

      if (error) throw error;
      loadData();
    } catch (error) {
      console.error('Error handling friend request:', error);
    }
  };

  const removeFriend = async (friendId: string) => {
    if (!user || !confirm('Remove this friend?')) return;

    try {
      const { error } = await supabase
        .from('friendships')
        .delete()
        .or(`and(requester_id.eq.${user.id},receiver_id.eq.${friendId}),and(requester_id.eq.${friendId},receiver_id.eq.${user.id})`);

      if (error) throw error;
      loadData();
    } catch (error) {
      console.error('Error removing friend:', error);
    }
  };

  const filteredUsers = users.filter((u) =>
    u.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.username.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredFriends = friends.filter((f) =>
    f.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    f.username.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
        <div className="flex space-x-4 mb-6">
          <button
            onClick={() => setActiveTab('all')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              activeTab === 'all'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            All Users
          </button>
          <button
            onClick={() => setActiveTab('friends')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              activeTab === 'friends'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            My Friends ({friends.length})
          </button>
          <button
            onClick={() => setActiveTab('requests')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors relative ${
              activeTab === 'requests'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Requests
            {requests.length > 0 && (
              <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                {requests.length}
              </span>
            )}
          </button>
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search users..."
            className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      ) : (
        <div className="space-y-4">
          {activeTab === 'all' &&
            filteredUsers.map((user) => (
              <div key={user.id} className="bg-white rounded-xl shadow-sm p-6 flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-full flex items-center justify-center text-white text-xl font-semibold">
                    {user.full_name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">{user.full_name}</h3>
                    <p className="text-sm text-gray-500">@{user.username}</p>
                    {user.university && (
                      <p className="text-sm text-gray-600 mt-1">{user.university}</p>
                    )}
                  </div>
                </div>
                {!user.isFriend && (
                  <button
                    onClick={() => sendFriendRequest(user.id)}
                    className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
                  >
                    <UserPlus size={18} />
                    <span>Add Friend</span>
                  </button>
                )}
              </div>
            ))}

          {activeTab === 'friends' &&
            filteredFriends.map((friend) => (
              <div key={friend.id} className="bg-white rounded-xl shadow-sm p-6 flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className="w-14 h-14 bg-gradient-to-br from-green-500 to-emerald-500 rounded-full flex items-center justify-center text-white text-xl font-semibold">
                    {friend.full_name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">{friend.full_name}</h3>
                    <p className="text-sm text-gray-500">@{friend.username}</p>
                    {friend.university && (
                      <p className="text-sm text-gray-600 mt-1">{friend.university}</p>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => removeFriend(friend.id)}
                  className="text-red-600 hover:bg-red-50 px-4 py-2 rounded-lg transition-colors flex items-center space-x-2"
                >
                  <UserX size={18} />
                  <span>Remove</span>
                </button>
              </div>
            ))}

          {activeTab === 'requests' &&
            (requests.length === 0 ? (
              <div className="bg-white rounded-xl shadow-sm p-12 text-center">
                <p className="text-gray-500">No pending friend requests</p>
              </div>
            ) : (
              requests.map((request) => (
                <div key={request.id} className="bg-white rounded-xl shadow-sm p-6 flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="w-14 h-14 bg-gradient-to-br from-orange-500 to-red-500 rounded-full flex items-center justify-center text-white text-xl font-semibold">
                      {request.requester.full_name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">{request.requester.full_name}</h3>
                      <p className="text-sm text-gray-500">@{request.requester.username}</p>
                    </div>
                  </div>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => handleFriendRequest(request.id, 'accepted')}
                      className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors flex items-center space-x-2"
                    >
                      <UserCheck size={18} />
                      <span>Accept</span>
                    </button>
                    <button
                      onClick={() => handleFriendRequest(request.id, 'rejected')}
                      className="bg-gray-200 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-300 transition-colors"
                    >
                      Decline
                    </button>
                  </div>
                </div>
              ))
            ))}
        </div>
      )}
    </div>
  );
}
