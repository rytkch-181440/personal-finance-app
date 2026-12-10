import { useState } from 'react'
import { Platform } from 'nitro-ui-core'
import { createBottomTabNavigator, createStackNavigator, NavigationContainer } from 'nitro-ui-navigation'
import { getAccessToken } from './lib/api/client'
import { AnalyticsPage } from './screens/analytics'
import { CalendarPage } from './screens/calendar'
import { CategoriesPage } from './screens/categories'
import { EntryPage } from './screens/entry'
import { HistoryPage } from './screens/history'
import { ImportPage } from './screens/import'
import { LoginPage } from './screens/login'

const Tab = createBottomTabNavigator()
const Stack = createStackNavigator()

function MainTabs() {
  return (
    <Tab.Navigator>
      <Tab.Screen
        name="Entry"
        component={EntryPage}
        options={{
          title: '記録',
          tabBarIcon: Platform.select({ ios: { sfSymbol: 'plus.circle' }, android: undefined }),
        }}
      />
      <Tab.Screen
        name="Calendar"
        component={CalendarPage}
        options={{
          title: 'カレンダー',
          tabBarIcon: Platform.select({ ios: { sfSymbol: 'calendar' }, android: undefined }),
        }}
      />
      <Tab.Screen
        name="History"
        component={HistoryPage}
        options={{
          title: '履歴',
          tabBarIcon: Platform.select({ ios: { sfSymbol: 'clock' }, android: undefined }),
        }}
      />
      <Tab.Screen
        name="Analytics"
        component={AnalyticsPage}
        options={{
          title: '分析',
          tabBarIcon: Platform.select({ ios: { sfSymbol: 'chart.bar' }, android: undefined }),
        }}
      />
      <Tab.Screen
        name="Import"
        component={ImportPage}
        options={{
          title: '取込',
          tabBarIcon: Platform.select({ ios: { sfSymbol: 'square.and.arrow.down' }, android: undefined }),
        }}
      />
    </Tab.Navigator>
  )
}

function RootStack() {
  const [authed, setAuthed] = useState(() => getAccessToken() !== null)

  if (!authed) {
    return <LoginPage onSuccess={() => setAuthed(true)} />
  }

  return (
    <Stack.Navigator>
      <Stack.Screen name="Main" component={MainTabs} options={{ headerShown: false }} />
      <Stack.Screen name="Categories" component={CategoriesPage} options={{ title: 'カテゴリ設定', presentation: 'modal' }} />
    </Stack.Navigator>
  )
}

export function App() {
  return (
    <NavigationContainer>
      <RootStack />
    </NavigationContainer>
  )
}
