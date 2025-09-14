<script setup lang="ts">
import InfiniteWaterfall from "./components/InfiniteWaterfall.vue";
</script>

<template>
    <div class="app">
        <h1>双列瀑布流</h1>

        <InfiniteWaterfall />
    </div>
</template>

<style scoped>
.app {
    min-height: 100vh;
    background: #fafafa;
}

h1 {
    text-align: center;
    padding: 20px 0;
    margin: 0;
    color: #333;
    font-size: 24px;
}
</style>
