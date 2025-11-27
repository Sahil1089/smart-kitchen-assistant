import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor
from sklearn.model_selection import train_test_split
import joblib
np.random.seed(0)
N = 2000
food_types = ['milk','tomato','apple','bread','cheese','leafy','egg']
ft_map = {f:i for i,f in enumerate(food_types)}
rows = []
for i in range(N):
    ft = np.random.choice(food_types)
    purchase_age = np.random.randint(0,3)
    temp = np.random.normal(5 if np.random.rand()<0.6 else 22, 3)
    humidity = np.clip(np.random.normal(60,15),10,100)
    typical = int(np.random.choice([3,5,7,10,14,30]))
    base = typical - purchase_age
    base = base - (ft_map[ft]*0.1)
    base = base - max(0,(temp-8))*0.25
    base = base - (humidity-50)*0.02
    days_until_spoil = max(0, base + np.random.normal(0,1.5))
    rows.append([ft_map[ft], purchase_age, temp, humidity, typical, days_until_spoil])
cols = ['food_type','purchase_age','temp','humidity','typical','days_until_spoil']
df = pd.DataFrame(rows, columns=cols)
X = df[['food_type','purchase_age','temp','humidity','typical']]
y = df['days_until_spoil']
X_train, X_test, y_train, y_test = train_test_split(X,y,test_size=0.2,random_state=0)
model = RandomForestRegressor(n_estimators=100,random_state=0)
model.fit(X_train,y_train)
print('train score', model.score(X_train,y_train))
print('test score', model.score(X_test,y_test))
joblib.dump({'model':model, 'food_types': list(food_types)}, 'model_joblib.pkl')
print('saved model_joblib.pkl')
