while true; do
    git pull
    echo "Latest commit:"
    git log -1 --format='%h - %s - %ci'
    sleep 1
done