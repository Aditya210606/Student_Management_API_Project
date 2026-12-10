from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    APP_NAME: str
    APP_VERSION: str
    DEBUG: bool
    HOST: str
    PORT: int
    DB_HOST:str
    DB_PORT:int
    DB_NAME:str
    
    DB_USER:str
    DB_PASSWORD:str 

    SECRET_KEY: str
    ALGORITHM: str
    ACCESS_TOKEN_EXPIRE_MINUTES: int

    RAZORPAY_KEY_ID: str
    RAZORPAY_KEY_SECRET: str
    
    model_config = SettingsConfigDict(env_file='.env', extra='ignore')

settings = Settings()